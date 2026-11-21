-- Read-only candidate discovery for the protected expired-job cleanup.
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
