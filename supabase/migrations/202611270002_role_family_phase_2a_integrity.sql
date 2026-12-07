BEGIN;

-- Fail before making changes if this migration is not being applied to the
-- reviewed Phase 1 schema and security model.
DO $preflight$
DECLARE
  v_constraint_definition text;
  v_admin_users_rls boolean;
BEGIN
  IF current_setting('server_version_num')::integer < 150000 THEN
    RAISE EXCEPTION 'Role-family usage view requires PostgreSQL 15 or later for security_invoker views.';
  END IF;

  IF to_regclass('public.role_families') IS NULL
     OR to_regclass('public.jobs') IS NULL
     OR to_regclass('public.career_guides') IS NULL
     OR to_regclass('public.admin_users') IS NULL THEN
    RAISE EXCEPTION 'Expected role_families, jobs, career_guides, and admin_users tables before Phase 2A.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'role_families'
      AND column_name IN ('id', 'slug', 'is_active')
    GROUP BY table_schema, table_name
    HAVING count(DISTINCT column_name) = 3
  ) OR NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'jobs'
      AND column_name = 'role_family_id'
  ) OR NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'career_guides'
      AND column_name IN ('role_family_id', 'role_family', 'updated_at')
    GROUP BY table_schema, table_name
    HAVING count(DISTINCT column_name) = 3
  ) THEN
    RAISE EXCEPTION 'Expected Phase 1 role-family columns are missing.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('jobs', 'career_guides')
      AND column_name = 'role_family_id'
      AND is_nullable <> 'YES'
  ) THEN
    RAISE EXCEPTION 'Phase 2A expects nullable role_family_id columns; no global NOT NULL change is permitted.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint AS constraint_row
    JOIN pg_catalog.pg_attribute AS local_column
      ON local_column.attrelid = constraint_row.conrelid
     AND local_column.attname = 'role_family_id'
     AND NOT local_column.attisdropped
    JOIN pg_catalog.pg_attribute AS referenced_column
      ON referenced_column.attrelid = constraint_row.confrelid
     AND referenced_column.attname = 'id'
     AND NOT referenced_column.attisdropped
    WHERE constraint_row.conrelid = 'public.jobs'::regclass
      AND constraint_row.confrelid = 'public.role_families'::regclass
      AND constraint_row.contype = 'f'
      AND constraint_row.confdeltype = 'r'
      AND constraint_row.conkey = ARRAY[local_column.attnum]::smallint[]
      AND constraint_row.confkey = ARRAY[referenced_column.attnum]::smallint[]
  ) OR NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint AS constraint_row
    JOIN pg_catalog.pg_attribute AS local_column
      ON local_column.attrelid = constraint_row.conrelid
     AND local_column.attname = 'role_family_id'
     AND NOT local_column.attisdropped
    JOIN pg_catalog.pg_attribute AS referenced_column
      ON referenced_column.attrelid = constraint_row.confrelid
     AND referenced_column.attname = 'id'
     AND NOT referenced_column.attisdropped
    WHERE constraint_row.conrelid = 'public.career_guides'::regclass
      AND constraint_row.confrelid = 'public.role_families'::regclass
      AND constraint_row.contype = 'f'
      AND constraint_row.confdeltype = 'r'
      AND constraint_row.conkey = ARRAY[local_column.attnum]::smallint[]
      AND constraint_row.confkey = ARRAY[referenced_column.attnum]::smallint[]
  ) THEN
    RAISE EXCEPTION 'Expected ON DELETE RESTRICT role-family foreign keys are missing or differ from Phase 1.';
  END IF;

  SELECT pg_catalog.regexp_replace(
           pg_catalog.lower(pg_catalog.pg_get_constraintdef(constraint_row.oid)),
           '[[:space:]]',
           '',
           'g'
         )
  INTO v_constraint_definition
  FROM pg_catalog.pg_constraint AS constraint_row
  WHERE constraint_row.conrelid = 'public.career_guides'::regclass
    AND constraint_row.conname = 'career_guides_role_family_key'
    AND constraint_row.contype = 'u';

  IF v_constraint_definition IS NULL THEN
    RAISE EXCEPTION 'Expected unique constraint public.career_guides_role_family_key was not found.';
  END IF;
  IF v_constraint_definition <> 'unique(role_family)' THEN
    RAISE EXCEPTION 'Expected career_guides_role_family_key to cover only role_family; found %.',
      v_constraint_definition;
  END IF;

  IF pg_catalog.to_regprocedure('public.career_guide_is_publication_ready(jsonb)') IS NULL THEN
    RAISE EXCEPTION 'The Career Guide publication-readiness function is missing.';
  END IF;
  IF position(
       'role_family_id' IN pg_catalog.pg_get_functiondef(
         pg_catalog.to_regprocedure('public.career_guide_is_publication_ready(jsonb)')
       )
     ) = 0
     OR NOT EXISTS (
       SELECT 1
       FROM pg_catalog.pg_constraint AS constraint_row
       WHERE constraint_row.conrelid = 'public.career_guides'::regclass
         AND constraint_row.conname = 'career_guides_publication_readiness'
         AND constraint_row.contype = 'c'
     ) THEN
    RAISE EXCEPTION 'The reviewed Career Guide publication-readiness function or CHECK constraint is missing or incompatible.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.career_guides AS guide
    JOIN public.role_families AS family
      ON family.id = guide.role_family_id
    WHERE guide.role_family IS DISTINCT FROM family.slug
  ) THEN
    RAISE EXCEPTION 'Existing assigned Career Guides contain legacy role_family values that do not match their family slug; review data before applying Phase 2A.';
  END IF;

  SELECT relation.relrowsecurity
  INTO v_admin_users_rls
  FROM pg_catalog.pg_class AS relation
  WHERE relation.oid = 'public.admin_users'::regclass;
  IF v_admin_users_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'public.admin_users must have RLS enabled for the invoker-security usage view.';
  END IF;

  -- Under security_invoker, the view's EXISTS check sees admin_users through
  -- the caller's own-row membership policy. Reject broad permissive SELECT
  -- policies that could make the check true for a non-admin caller.
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_policies AS policy
    WHERE policy.schemaname = 'public'
      AND policy.tablename = 'admin_users'
      AND policy.cmd IN ('SELECT', 'ALL')
      AND policy.permissive = 'PERMISSIVE'
      AND 'authenticated'::name = ANY(policy.roles)
      AND pg_catalog.regexp_replace(
        pg_catalog.lower(coalesce(policy.qual, '')),
        '[[:space:]]',
        '',
        'g'
      ) IN (
        'auth.uid()=id',
        '(auth.uid()=id)',
        'id=auth.uid()',
        '(id=auth.uid())'
      )
  ) OR EXISTS (
    SELECT 1
    FROM pg_catalog.pg_policies AS policy
    WHERE policy.schemaname = 'public'
      AND policy.tablename = 'admin_users'
      AND policy.cmd IN ('SELECT', 'ALL')
      AND policy.permissive = 'PERMISSIVE'
      AND (
        'authenticated'::name = ANY(policy.roles)
        OR 'public'::name = ANY(policy.roles)
      )
      AND pg_catalog.regexp_replace(
        pg_catalog.lower(coalesce(policy.qual, '')),
        '[[:space:]]',
        '',
        'g'
      ) NOT IN (
        'auth.uid()=id',
        '(auth.uid()=id)',
        'id=auth.uid()',
        '(id=auth.uid())'
      )
  ) THEN
    RAISE EXCEPTION 'Expected an authenticated own-row admin_users SELECT policy, with no broader permissive SELECT policy.';
  END IF;

  IF NOT pg_catalog.has_table_privilege('authenticated', 'public.role_families', 'SELECT')
     OR NOT pg_catalog.has_table_privilege('authenticated', 'public.jobs', 'SELECT')
     OR NOT pg_catalog.has_table_privilege('authenticated', 'public.career_guides', 'SELECT')
     OR NOT pg_catalog.has_table_privilege('authenticated', 'public.admin_users', 'SELECT') THEN
    RAISE EXCEPTION 'Authenticated users need SELECT privileges on the invoker view source tables; verify grants before applying Phase 2A.';
  END IF;

  IF to_regclass('public.role_family_usage_counts') IS NOT NULL
     OR pg_catalog.to_regprocedure('public.enforce_job_role_family_assignment()') IS NOT NULL
     OR pg_catalog.to_regprocedure('public.enforce_career_guide_role_family_assignment()') IS NOT NULL
     OR pg_catalog.to_regprocedure('public.sync_career_guide_legacy_role_family_slug()') IS NOT NULL
     OR EXISTS (
       SELECT 1
       FROM pg_catalog.pg_trigger AS trigger_row
       WHERE NOT trigger_row.tgisinternal
         AND trigger_row.tgname IN (
           'jobs_enforce_role_family_assignment',
           'career_guides_enforce_role_family_assignment',
           'role_families_sync_career_guide_slug'
         )
     ) THEN
    RAISE EXCEPTION 'A Phase 2A view, function, or trigger name is already in use; inspect schema before applying.';
  END IF;
END;
$preflight$;

-- Remove only the legacy one-guide-per-family constraint. Keep the legacy
-- text column, NOT NULL property, and slug-format check for compatibility.
ALTER TABLE public.career_guides
  DROP CONSTRAINT career_guides_role_family_key;

CREATE OR REPLACE FUNCTION public.sync_career_guide_legacy_role_family_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
BEGIN
  IF NEW.slug IS DISTINCT FROM OLD.slug THEN
    -- This update participates in the role-family slug transaction. The
    -- Career Guide assignment trigger will re-read the current slug and keep
    -- the compatibility field canonical. Its updated_at handling is explicit
    -- because Career Guides have no database timestamp trigger.
    UPDATE public.career_guides AS guide
    SET role_family = NEW.slug,
        updated_at = pg_catalog.clock_timestamp()
    WHERE guide.role_family_id = NEW.id
      AND guide.role_family IS DISTINCT FROM NEW.slug;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER role_families_sync_career_guide_slug
  AFTER UPDATE OF slug ON public.role_families
  FOR EACH ROW
  WHEN (OLD.slug IS DISTINCT FROM NEW.slug)
  EXECUTE FUNCTION public.sync_career_guide_legacy_role_family_slug();

CREATE OR REPLACE FUNCTION public.enforce_job_role_family_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_family_is_active boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.role_family_id IS NOT DISTINCT FROM OLD.role_family_id THEN
      -- An existing assignment may remain unchanged even after deactivation.
      RETURN NEW;
    END IF;
  END IF;

  -- Job classification is optional, and clearing it is allowed.
  IF NEW.role_family_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- FOR SHARE conflicts with updates of is_active (which normally take a
  -- NO KEY UPDATE lock), so validation cannot race a concurrent deactivation.
  SELECT family.is_active
  INTO v_family_is_active
  FROM public.role_families AS family
  WHERE family.id = NEW.role_family_id
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Role family % does not exist.', NEW.role_family_id
      USING ERRCODE = '23503';
  END IF;
  IF v_family_is_active IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'New job assignments must reference an active role family.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER jobs_enforce_role_family_assignment
  BEFORE INSERT OR UPDATE OF role_family_id ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_job_role_family_assignment();

CREATE OR REPLACE FUNCTION public.enforce_career_guide_role_family_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_family_slug text;
  v_family_is_active boolean;
  v_assignment_changed boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_assignment_changed := NEW.role_family_id IS DISTINCT FROM OLD.role_family_id;

    IF OLD.role_family_id IS NOT NULL AND NEW.role_family_id IS NULL THEN
      RAISE EXCEPTION 'Career Guide role-family assignments cannot be cleared.'
        USING ERRCODE = '23514';
    END IF;

    -- A legacy unassigned row can still be edited without being forced into
    -- an invented family. Preserve its text until an active family is chosen.
    IF NEW.role_family_id IS NULL THEN
      NEW.role_family := OLD.role_family;
      RETURN NEW;
    END IF;

    IF v_assignment_changed
       OR NEW.role_family IS DISTINCT FROM OLD.role_family THEN
      NEW.updated_at := pg_catalog.clock_timestamp();
    END IF;
  ELSE
    v_assignment_changed := true;
    IF NEW.role_family_id IS NULL THEN
      RAISE EXCEPTION 'New Career Guides must be assigned an active role family.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  -- Assignment changes require an active family. An unchanged inactive family
  -- remains valid. FOR SHARE serializes this check against deactivation.
  SELECT family.slug, family.is_active
  INTO v_family_slug, v_family_is_active
  FROM public.role_families AS family
  WHERE family.id = NEW.role_family_id
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Role family % does not exist.', NEW.role_family_id
      USING ERRCODE = '23503';
  END IF;
  IF v_assignment_changed AND v_family_is_active IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'New Career Guide assignments must reference an active role family.'
      USING ERRCODE = '23514';
  END IF;

  -- The UUID is canonical. Never allow a caller to leave the legacy text
  -- value inconsistent, including during the parent slug-propagation update.
  NEW.role_family := v_family_slug;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER career_guides_enforce_role_family_assignment
  BEFORE INSERT OR UPDATE OF role_family_id, role_family ON public.career_guides
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_career_guide_role_family_assignment();

-- Aggregate each relationship independently to avoid job/guide join
-- multiplication. security_invoker ensures base-table privileges and RLS are
-- evaluated as the querying role. The membership predicate plus the verified
-- admin_users own-row SELECT policy makes non-admin results empty.
CREATE VIEW public.role_family_usage_counts
WITH (security_invoker = true)
AS
WITH job_counts AS (
  SELECT job.role_family_id, pg_catalog.count(*)::bigint AS job_count
  FROM public.jobs AS job
  WHERE job.role_family_id IS NOT NULL
  GROUP BY job.role_family_id
), guide_counts AS (
  SELECT guide.role_family_id, pg_catalog.count(*)::bigint AS career_guide_count
  FROM public.career_guides AS guide
  WHERE guide.role_family_id IS NOT NULL
  GROUP BY guide.role_family_id
)
SELECT
  family.id AS role_family_id,
  coalesce(job_counts.job_count, 0::bigint) AS job_count,
  coalesce(guide_counts.career_guide_count, 0::bigint) AS career_guide_count
FROM public.role_families AS family
LEFT JOIN job_counts ON job_counts.role_family_id = family.id
LEFT JOIN guide_counts ON guide_counts.role_family_id = family.id
WHERE EXISTS (
  SELECT 1
  FROM public.admin_users AS admin
  WHERE admin.id = auth.uid()
);

REVOKE ALL ON TABLE public.role_family_usage_counts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.role_family_usage_counts TO authenticated;

COMMENT ON VIEW public.role_family_usage_counts IS
  'Admin-only role-family association counts; security-invoker RLS remains active on all source tables.';

-- Manual verification queries for a controlled post-application review:
--
-- 1. Confirm the legacy uniqueness restriction is gone:
-- SELECT conname, pg_catalog.pg_get_constraintdef(oid)
-- FROM pg_catalog.pg_constraint
-- WHERE conrelid = 'public.career_guides'::regclass
--   AND conname = 'career_guides_role_family_key';
--
-- 2-4. Confirm the three integrity triggers exist and are enabled:
-- SELECT trigger_row.tgname, relation.relname AS table_name,
--        trigger_row.tgenabled
-- FROM pg_catalog.pg_trigger AS trigger_row
-- JOIN pg_catalog.pg_class AS relation ON relation.oid = trigger_row.tgrelid
-- WHERE NOT trigger_row.tgisinternal
--   AND trigger_row.tgname IN (
--     'role_families_sync_career_guide_slug',
--     'jobs_enforce_role_family_assignment',
--     'career_guides_enforce_role_family_assignment'
--   )
-- ORDER BY relation.relname, trigger_row.tgname;
--
-- 5. Confirm the usage view is security-invoker:
-- SELECT relation.relname, relation.reloptions
-- FROM pg_catalog.pg_class AS relation
-- WHERE relation.oid = 'public.role_family_usage_counts'::regclass;
--
-- 6. Confirm view grants and the admin-only predicate:
-- SELECT grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public'
--   AND table_name = 'role_family_usage_counts'
-- ORDER BY grantee, privilege_type;
-- SELECT pg_catalog.pg_get_viewdef('public.role_family_usage_counts'::regclass, true);
--
-- 7. Capture before/after values for existing guide identity/publication fields:
-- SELECT id, slug, publication_status, published_at
-- FROM public.career_guides
-- ORDER BY id;
--
-- 8. Confirm family assignments remain linked:
-- SELECT guide.id, guide.role_family_id, family.slug
-- FROM public.career_guides AS guide
-- LEFT JOIN public.role_families AS family ON family.id = guide.role_family_id
-- ORDER BY guide.id;
--
-- 9. Confirm assigned guides' compatibility text matches the canonical slug:
-- SELECT guide.id, guide.role_family, family.slug
-- FROM public.career_guides AS guide
-- JOIN public.role_families AS family ON family.id = guide.role_family_id
-- WHERE guide.role_family IS DISTINCT FROM family.slug;

COMMIT;
