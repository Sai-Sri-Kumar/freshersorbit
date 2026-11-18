-- Update dry-run eligibility for legacy verified listings and add a guarded,
-- per-job permanent deletion operation. No schedule is configured here.
CREATE OR REPLACE FUNCTION public.get_expired_job_cleanup_candidates(
  p_after_job_id uuid DEFAULT NULL,
  p_batch_size integer DEFAULT 500,
  p_as_of timestamptz DEFAULT NULL
)
RETURNS TABLE (
  job_id uuid,
  slug text,
  title text,
  publication_status text,
  verification_status text,
  published_at timestamptz,
  verified_at timestamptz,
  deadline date,
  expires_at timestamptz,
  effective_expiry timestamptz,
  deletion_eligible_at timestamptz,
  evaluated_at timestamptz,
  eligible_for_deletion boolean
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
SET timezone = 'UTC'
AS $$
  WITH evaluation_clock AS (
    SELECT COALESCE(p_as_of, statement_timestamp()) AS evaluated_at
  ),
  expired_jobs AS (
    SELECT
      j.id AS job_id,
      j.slug,
      j.title,
      j.publication_status::text AS publication_status,
      j.verification_status::text AS verification_status,
      j.published_at,
      j.verified_at,
      j.deadline,
      j.expires_at,
      CASE
        WHEN j.deadline IS NOT NULL AND j.expires_at IS NOT NULL THEN LEAST(
          ((j.deadline + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'),
          j.expires_at
        )
        WHEN j.deadline IS NOT NULL THEN ((j.deadline + 1)::timestamp AT TIME ZONE 'Asia/Kolkata')
        ELSE j.expires_at
      END AS effective_expiry,
      clock.evaluated_at
    FROM public.jobs AS j
    CROSS JOIN evaluation_clock AS clock
    WHERE j.publication_status IN ('published', 'expired')
      AND j.verification_status = 'verified'
      AND (j.deadline IS NOT NULL OR j.expires_at IS NOT NULL)
      AND (p_after_job_id IS NULL OR j.id > p_after_job_id)
  ),
  past_expiry AS (
    SELECT *
    FROM expired_jobs
    WHERE effective_expiry <= evaluated_at
  )
  SELECT
    job_id,
    slug,
    title,
    publication_status,
    verification_status,
    published_at,
    verified_at,
    deadline,
    expires_at,
    effective_expiry,
    effective_expiry + INTERVAL '7 days' AS deletion_eligible_at,
    evaluated_at,
    effective_expiry + INTERVAL '7 days' <= evaluated_at AS eligible_for_deletion
  FROM past_expiry
  ORDER BY job_id
  LIMIT GREATEST(1, LEAST(COALESCE(p_batch_size, 500), 500));
$$;

REVOKE ALL ON FUNCTION public.get_expired_job_cleanup_candidates(uuid, integer, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_expired_job_cleanup_candidates(uuid, integer, timestamptz)
  TO service_role;

-- The database-side switch is separate from the application environment flag.
-- It is created disabled and intentionally is not enabled by this migration.
CREATE TABLE IF NOT EXISTS public.expired_job_cleanup_config (
  config_key text PRIMARY KEY DEFAULT 'singleton' CHECK (config_key = 'singleton'),
  deletion_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

INSERT INTO public.expired_job_cleanup_config (config_key, deletion_enabled, updated_at)
VALUES ('singleton', false, clock_timestamp())
ON CONFLICT (config_key) DO UPDATE
SET deletion_enabled = false,
    updated_at = clock_timestamp();

-- After explicit approval only, enable at the database level with:
-- UPDATE public.expired_job_cleanup_config
-- SET deletion_enabled = true, updated_at = clock_timestamp()
-- WHERE config_key = 'singleton';
-- Disable again with the same statement setting deletion_enabled = false.

ALTER TABLE public.expired_job_cleanup_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.expired_job_cleanup_config FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.expired_job_cleanup_config TO service_role;
DROP POLICY IF EXISTS expired_job_cleanup_config_service_read ON public.expired_job_cleanup_config;
CREATE POLICY expired_job_cleanup_config_service_read
  ON public.expired_job_cleanup_config
  FOR SELECT TO service_role
  USING (true);

-- This table is an operational audit only; it contains no recoverable job payload.
CREATE TABLE IF NOT EXISTS public.expired_job_cleanup_audit (
  job_id uuid PRIMARY KEY,
  slug text NOT NULL,
  effective_expiry timestamptz NOT NULL,
  deletion_timestamp timestamptz NOT NULL,
  execution_id uuid NOT NULL
);

ALTER TABLE public.expired_job_cleanup_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.expired_job_cleanup_audit FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.expired_job_cleanup_audit TO service_role;
GRANT INSERT ON TABLE public.expired_job_cleanup_audit TO service_role;
DROP POLICY IF EXISTS expired_job_cleanup_audit_service_read ON public.expired_job_cleanup_audit;
CREATE POLICY expired_job_cleanup_audit_service_read
  ON public.expired_job_cleanup_audit
  FOR SELECT TO service_role
  USING (true);
DROP POLICY IF EXISTS expired_job_cleanup_audit_service_insert ON public.expired_job_cleanup_audit;
CREATE POLICY expired_job_cleanup_audit_service_insert
  ON public.expired_job_cleanup_audit
  FOR INSERT TO service_role
  WITH CHECK (true);

-- Remove the earlier unguarded signature if this migration is applied over it.
DROP FUNCTION IF EXISTS public.delete_expired_job_if_eligible(uuid);

CREATE OR REPLACE FUNCTION public.delete_expired_job_if_eligible(
  p_job_id uuid,
  p_execution_id uuid
)
RETURNS TABLE (
  result_status text,
  result_job_id uuid,
  result_slug text,
  result_effective_expiry timestamptz,
  result_deletion_timestamp timestamptz,
  dependency_constraint text
)
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = pg_catalog
SET timezone = 'UTC'
AS $$
DECLARE
  v_job public.jobs%ROWTYPE;
  v_cleanup_enabled boolean;
  v_existing_audit public.expired_job_cleanup_audit%ROWTYPE;
  v_effective_expiry timestamptz;
  v_deadline_expiry timestamptz;
  v_now timestamptz;
  v_fk record;
  v_join_predicate text;
  v_has_dependents boolean;
  v_deletion_timestamp timestamptz;
  v_deleted_id uuid;
BEGIN
  IF p_execution_id IS NULL THEN
    RAISE EXCEPTION 'Cleanup execution identifier is required';
  END IF;

  -- A retry with the same execution ID returns the committed audit result.
  -- This remains a read-only reconciliation even if the deletion switch was
  -- disabled after the original transaction committed.
  SELECT audit.*
  INTO v_existing_audit
  FROM public.expired_job_cleanup_audit AS audit
  WHERE audit.job_id = p_job_id
    AND audit.execution_id = p_execution_id;

  IF FOUND THEN
    RETURN QUERY SELECT
      'deleted',
      v_existing_audit.job_id,
      v_existing_audit.slug,
      v_existing_audit.effective_expiry,
      v_existing_audit.deletion_timestamp,
      NULL::text;
    RETURN;
  END IF;

  -- Hold a shared row lock so disabling the switch waits for in-flight deletes.
  SELECT config.deletion_enabled
  INTO v_cleanup_enabled
  FROM public.expired_job_cleanup_config AS config
  WHERE config.config_key = 'singleton'
  FOR SHARE;

  IF NOT FOUND OR v_cleanup_enabled IS NOT TRUE THEN
    RETURN QUERY SELECT 'deletion_disabled', p_job_id, NULL::text, NULL::timestamptz, NULL::timestamptz, NULL::text;
    RETURN;
  END IF;

  SELECT *
  INTO v_job
  FROM public.jobs AS j
  WHERE j.id = p_job_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found', p_job_id, NULL::text, NULL::timestamptz, NULL::timestamptz, NULL::text;
    RETURN;
  END IF;

  v_now := clock_timestamp();
  v_deadline_expiry := CASE
    WHEN v_job.deadline IS NULL THEN NULL
    ELSE ((v_job.deadline + 1)::timestamp AT TIME ZONE 'Asia/Kolkata')
  END;

  IF v_deadline_expiry IS NOT NULL AND v_job.expires_at IS NOT NULL THEN
    v_effective_expiry := LEAST(v_deadline_expiry, v_job.expires_at);
  ELSE
    v_effective_expiry := COALESCE(v_deadline_expiry, v_job.expires_at);
  END IF;

  IF v_job.publication_status::text NOT IN ('published', 'expired')
    OR v_job.verification_status::text <> 'verified'
    OR v_effective_expiry IS NULL
    OR v_effective_expiry + INTERVAL '7 days' > v_now
  THEN
    RETURN QUERY SELECT 'not_eligible', v_job.id, v_job.slug, v_effective_expiry, NULL::timestamptz, NULL::text;
    RETURN;
  END IF;

  -- Block deletion if any row in any FK-dependent table references this job.
  -- This prevents ON DELETE CASCADE from silently removing related records.
  FOR v_fk IN
    SELECT
      constraint_row.conname AS constraint_name,
      child_schema.nspname AS schema_name,
      child_table.relname AS table_name,
      constraint_row.conrelid AS child_relid,
      constraint_row.conkey AS child_keys,
      constraint_row.confkey AS parent_keys
    FROM pg_catalog.pg_constraint AS constraint_row
    JOIN pg_catalog.pg_class AS child_table ON child_table.oid = constraint_row.conrelid
    JOIN pg_catalog.pg_namespace AS child_schema ON child_schema.oid = child_table.relnamespace
    WHERE constraint_row.contype = 'f'
      AND constraint_row.confrelid = 'public.jobs'::regclass
    ORDER BY constraint_row.oid
  LOOP
    SELECT pg_catalog.string_agg(
      pg_catalog.format('c.%I = p.%I', child_column.attname, parent_column.attname),
      ' AND ' ORDER BY child_key.ordinality
    )
    INTO v_join_predicate
    FROM unnest(v_fk.child_keys) WITH ORDINALITY AS child_key(attnum, ordinality)
    JOIN unnest(v_fk.parent_keys) WITH ORDINALITY AS parent_key(attnum, ordinality)
      USING (ordinality)
    JOIN pg_catalog.pg_attribute AS child_column
      ON child_column.attrelid = v_fk.child_relid
        AND child_column.attnum = child_key.attnum
        AND NOT child_column.attisdropped
    JOIN pg_catalog.pg_attribute AS parent_column
      ON parent_column.attrelid = 'public.jobs'::regclass
        AND parent_column.attnum = parent_key.attnum
        AND NOT parent_column.attisdropped;

    IF v_join_predicate IS NULL THEN
      RAISE EXCEPTION 'Unable to inspect foreign key % safely', v_fk.constraint_name;
    END IF;

    EXECUTE pg_catalog.format(
      'SELECT EXISTS (SELECT 1 FROM %I.%I AS c JOIN public.jobs AS p ON p.id = $1 WHERE %s)',
      v_fk.schema_name,
      v_fk.table_name,
      v_join_predicate
    )
    INTO v_has_dependents
    USING p_job_id;

    IF v_has_dependents THEN
      RETURN QUERY SELECT 'dependency_blocked', v_job.id, v_job.slug, v_effective_expiry, NULL::timestamptz, v_fk.constraint_name;
      RETURN;
    END IF;
  END LOOP;

  DELETE FROM public.jobs AS j
  WHERE j.id = p_job_id
  RETURNING j.id INTO v_deleted_id;

  IF v_deleted_id IS NULL THEN
    RETURN QUERY SELECT 'not_found', p_job_id, NULL::text, NULL::timestamptz, NULL::timestamptz, NULL::text;
    RETURN;
  END IF;

  v_deletion_timestamp := clock_timestamp();
  -- Same transaction as DELETE: if the audit insert fails, the delete rolls back.
  INSERT INTO public.expired_job_cleanup_audit (
    job_id,
    slug,
    effective_expiry,
    deletion_timestamp,
    execution_id
  )
  VALUES (
    v_job.id,
    v_job.slug,
    v_effective_expiry,
    v_deletion_timestamp,
    p_execution_id
  );

  RETURN QUERY SELECT 'deleted', v_job.id, v_job.slug, v_effective_expiry, v_deletion_timestamp, NULL::text;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_expired_job_if_eligible(uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_expired_job_if_eligible(uuid, uuid)
  TO service_role;
