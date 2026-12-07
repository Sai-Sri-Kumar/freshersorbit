-- Keep public Career Guide directory and sitemap reads metadata-only while
-- applying the same publication validation contract as lib/career-guides.ts.

CREATE OR REPLACE FUNCTION public.career_guide_json_nonempty_string(p_value jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = pg_catalog
AS $function$
DECLARE
  -- Match ECMAScript String.prototype.trim() whitespace at both ends.
  v_trim_chars CONSTANT text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
BEGIN
  IF pg_catalog.jsonb_typeof(p_value) IS DISTINCT FROM 'string' THEN
    RETURN false;
  END IF;

  RETURN pg_catalog.btrim(p_value #>> '{}', v_trim_chars) <> '';
END;
$function$;

CREATE OR REPLACE FUNCTION public.career_guide_json_has_only_keys(
  p_value jsonb,
  p_allowed_keys text[]
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = pg_catalog
AS $function$
DECLARE
  v_key text;
BEGIN
  IF pg_catalog.jsonb_typeof(p_value) IS DISTINCT FROM 'object'
     OR p_allowed_keys IS NULL THEN
    RETURN false;
  END IF;

  FOR v_key IN
    SELECT entry.key
    FROM pg_catalog.jsonb_each(p_value) AS entry(key, value)
  LOOP
    IF NOT (v_key = ANY (p_allowed_keys)) THEN
      RETURN false;
    END IF;
  END LOOP;

  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.career_guide_json_string_array_valid(
  p_value jsonb,
  p_allow_empty_strings boolean,
  p_minimum_count integer
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = pg_catalog
AS $function$
DECLARE
  v_item jsonb;
  v_count integer := 0;
BEGIN
  IF pg_catalog.jsonb_typeof(p_value) IS DISTINCT FROM 'array'
     OR p_allow_empty_strings IS NULL
     OR p_minimum_count IS NULL
     OR p_minimum_count < 0 THEN
    RETURN false;
  END IF;

  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(p_value) AS entry(value)
  LOOP
    IF pg_catalog.jsonb_typeof(v_item) IS DISTINCT FROM 'string' THEN
      RETURN false;
    END IF;
    IF NOT p_allow_empty_strings
       AND NOT public.career_guide_json_nonempty_string(v_item) THEN
      RETURN false;
    END IF;
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count >= p_minimum_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.career_guide_json_timestamp_valid(p_value jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = pg_catalog
AS $function$
DECLARE
  v_text text;
  v_parts text[];
  v_year integer;
  v_month integer;
  v_day integer;
  v_hour integer;
  v_minute integer;
  v_second integer;
  v_offset_hour integer := 0;
  v_offset_minute integer := 0;
  v_days_in_month integer;
  v_leap_year boolean;
BEGIN
  IF pg_catalog.jsonb_typeof(p_value) IS DISTINCT FROM 'string' THEN
    RETURN false;
  END IF;

  v_text := p_value #>> '{}';
  v_parts := pg_catalog.regexp_match(
    v_text,
    '^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(\.[0-9]+)?(Z|([+-])([0-9]{2})(:?([0-9]{2})))$',
    'i'
  );
  IF v_parts IS NULL THEN
    RETURN false;
  END IF;

  v_year := v_parts[1]::integer;
  v_month := v_parts[2]::integer;
  v_day := v_parts[3]::integer;
  v_hour := v_parts[4]::integer;
  v_minute := v_parts[5]::integer;
  v_second := v_parts[6]::integer;

  IF v_parts[10] IS NOT NULL THEN
    v_offset_hour := v_parts[10]::integer;
  END IF;
  IF v_parts[12] IS NOT NULL THEN
    v_offset_minute := v_parts[12]::integer;
  END IF;

  IF v_year = 0
     OR v_month < 1 OR v_month > 12
     OR v_hour > 23 OR v_minute > 59 OR v_second > 59
     OR v_offset_hour > 23 OR v_offset_minute > 59 THEN
    RETURN false;
  END IF;

  v_leap_year := (v_year % 4 = 0 AND (v_year % 100 <> 0 OR v_year % 400 = 0));
  v_days_in_month := CASE v_month
    WHEN 2 THEN CASE WHEN v_leap_year THEN 29 ELSE 28 END
    WHEN 4 THEN 30
    WHEN 6 THEN 30
    WHEN 9 THEN 30
    WHEN 11 THEN 30
    ELSE 31
  END;

  RETURN v_day >= 1 AND v_day <= v_days_in_month;
END;
$function$;

CREATE OR REPLACE FUNCTION public.career_guide_is_publication_ready(p_guide jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = pg_catalog
AS $function$
DECLARE
  v_content jsonb;
  v_group jsonb;
  v_item jsonb;
  v_nested jsonb;
  v_key text;
  v_count integer;
  v_item_count integer;
  v_required_top_level_keys CONSTANT text[] := ARRAY[
    'id', 'title', 'slug', 'role_family', 'short_description', 'content',
    'content_version', 'publication_status', 'meta_title', 'meta_description',
    'created_at', 'updated_at', 'published_at'
  ];
  v_content_keys CONSTANT text[] := ARRAY[
    'role_overview', 'skills_required', 'programming_languages_and_tools',
    'core_concepts', 'practical_projects', 'interview_preparation',
    'interview_questions', 'resume_preparation', 'learning_roadmap'
  ];
BEGIN
  IF NOT public.career_guide_json_has_only_keys(p_guide, v_required_top_level_keys)
     OR NOT (p_guide ?& v_required_top_level_keys) THEN
    RETURN false;
  END IF;

  IF pg_catalog.jsonb_typeof(p_guide -> 'id') IS DISTINCT FROM 'string'
     OR (p_guide ->> 'id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     OR NOT public.career_guide_json_nonempty_string(p_guide -> 'title')
     OR pg_catalog.jsonb_typeof(p_guide -> 'slug') IS DISTINCT FROM 'string'
     OR (p_guide ->> 'slug') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     OR pg_catalog.jsonb_typeof(p_guide -> 'role_family') IS DISTINCT FROM 'string'
     OR (p_guide ->> 'role_family') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     OR NOT public.career_guide_json_nonempty_string(p_guide -> 'short_description')
     OR p_guide -> 'publication_status' IS DISTINCT FROM '"published"'::jsonb
     OR p_guide -> 'content_version' IS DISTINCT FROM '1'::jsonb
     OR (pg_catalog.jsonb_typeof(p_guide -> 'meta_title') IS DISTINCT FROM 'null'
         AND pg_catalog.jsonb_typeof(p_guide -> 'meta_title') IS DISTINCT FROM 'string')
     OR (pg_catalog.jsonb_typeof(p_guide -> 'meta_description') IS DISTINCT FROM 'null'
         AND pg_catalog.jsonb_typeof(p_guide -> 'meta_description') IS DISTINCT FROM 'string')
     OR NOT public.career_guide_json_timestamp_valid(p_guide -> 'created_at')
     OR NOT public.career_guide_json_timestamp_valid(p_guide -> 'updated_at')
     OR NOT public.career_guide_json_timestamp_valid(p_guide -> 'published_at') THEN
    RETURN false;
  END IF;

  v_content := p_guide -> 'content';
  IF NOT public.career_guide_json_has_only_keys(v_content, v_content_keys)
     OR NOT public.career_guide_json_nonempty_string(v_content -> 'role_overview') THEN
    RETURN false;
  END IF;

  IF NOT (v_content ? 'skills_required')
     OR NOT public.career_guide_json_string_array_valid(v_content -> 'skills_required', false, 3)
     OR NOT (v_content ? 'core_concepts')
     OR NOT public.career_guide_json_string_array_valid(v_content -> 'core_concepts', false, 3)
     OR NOT (v_content ? 'interview_preparation')
     OR NOT public.career_guide_json_string_array_valid(v_content -> 'interview_preparation', false, 3)
     OR NOT (v_content ? 'resume_preparation')
     OR NOT public.career_guide_json_string_array_valid(v_content -> 'resume_preparation', false, 3) THEN
    RETURN false;
  END IF;

  IF NOT (v_content ? 'programming_languages_and_tools') THEN
    RETURN false;
  END IF;
  v_group := v_content -> 'programming_languages_and_tools';
  IF NOT public.career_guide_json_has_only_keys(v_group, ARRAY['languages', 'tools']) THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOREACH v_key IN ARRAY ARRAY['languages', 'tools'] LOOP
    IF v_group ? v_key THEN
      v_nested := v_group -> v_key;
      IF NOT public.career_guide_json_string_array_valid(v_nested, false, 0) THEN
        RETURN false;
      END IF;
      SELECT pg_catalog.count(*)::integer
      INTO v_item_count
      FROM pg_catalog.jsonb_array_elements(v_nested) AS entry(value);
      v_count := v_count + v_item_count;
    END IF;
  END LOOP;
  IF v_count < 1 THEN
    RETURN false;
  END IF;

  IF NOT (v_content ? 'practical_projects')
     OR pg_catalog.jsonb_typeof(v_content -> 'practical_projects') IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(v_content -> 'practical_projects') AS entry(value)
  LOOP
    IF NOT public.career_guide_json_has_only_keys(v_item, ARRAY['title', 'description', 'skills'])
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'title')
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'description') THEN
      RETURN false;
    END IF;
    IF v_item ? 'skills'
       AND NOT public.career_guide_json_string_array_valid(v_item -> 'skills', true, 0) THEN
      RETURN false;
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count < 2 THEN
    RETURN false;
  END IF;

  IF NOT (v_content ? 'interview_questions')
     OR pg_catalog.jsonb_typeof(v_content -> 'interview_questions') IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(v_content -> 'interview_questions') AS entry(value)
  LOOP
    IF NOT public.career_guide_json_has_only_keys(v_item, ARRAY['question', 'answer_outline'])
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'question') THEN
      RETURN false;
    END IF;
    IF v_item ? 'answer_outline'
       AND pg_catalog.jsonb_typeof(v_item -> 'answer_outline') IS DISTINCT FROM 'string' THEN
      RETURN false;
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count < 5 THEN
    RETURN false;
  END IF;

  IF NOT (v_content ? 'learning_roadmap')
     OR pg_catalog.jsonb_typeof(v_content -> 'learning_roadmap') IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(v_content -> 'learning_roadmap') AS entry(value)
  LOOP
    IF NOT public.career_guide_json_has_only_keys(v_item, ARRAY['stage', 'outcome', 'steps'])
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'stage')
       OR NOT (v_item ? 'steps')
       OR pg_catalog.jsonb_typeof(v_item -> 'steps') IS DISTINCT FROM 'array'
       OR NOT public.career_guide_json_string_array_valid(v_item -> 'steps', false, 1) THEN
      RETURN false;
    END IF;
    IF v_item ? 'outcome'
       AND pg_catalog.jsonb_typeof(v_item -> 'outcome') IS DISTINCT FROM 'string' THEN
      RETURN false;
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count < 3 THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$function$;

COMMENT ON FUNCTION public.career_guide_is_publication_ready(jsonb) IS
  'Pure JSONB parity check for the published Career Guide contract in lib/career-guides.ts.';

-- Do not deploy a filtering view that would silently hide an already-published
-- malformed record. Stop migration application and require the record to be
-- reviewed through the existing admin workflow first.
DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.career_guides AS guide
    WHERE guide.publication_status = 'published'
      AND NOT public.career_guide_is_publication_ready(pg_catalog.to_jsonb(guide))
  ) THEN
    RAISE EXCEPTION
      'Career Guide publication readiness migration found published records that fail validation; review them before applying this migration.';
  END IF;
END;
$migration$;

-- Keep future database writes consistent with the application publication
-- validator, so the public view cannot silently hide newly malformed guides.
ALTER TABLE public.career_guides
  ADD CONSTRAINT career_guides_publication_readiness
  CHECK (
    publication_status <> 'published'
    OR public.career_guide_is_publication_ready(pg_catalog.to_jsonb(career_guides))
  );

CREATE OR REPLACE VIEW public.career_guides_public
WITH (security_invoker = true)
AS
SELECT
  guide.id,
  guide.title,
  guide.slug,
  guide.role_family,
  guide.short_description,
  guide.publication_status,
  guide.published_at,
  guide.updated_at
FROM public.career_guides AS guide
WHERE guide.publication_status = 'published'
  AND guide.published_at IS NOT NULL
  AND public.career_guide_is_publication_ready(pg_catalog.to_jsonb(guide));

REVOKE ALL ON FUNCTION public.career_guide_json_nonempty_string(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.career_guide_json_has_only_keys(jsonb, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.career_guide_json_string_array_valid(jsonb, boolean, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.career_guide_json_timestamp_valid(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.career_guide_is_publication_ready(jsonb) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.career_guide_json_nonempty_string(jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.career_guide_json_has_only_keys(jsonb, text[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.career_guide_json_string_array_valid(jsonb, boolean, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.career_guide_json_timestamp_valid(jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.career_guide_is_publication_ready(jsonb) TO anon, authenticated;

REVOKE ALL ON TABLE public.career_guides_public FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.career_guides_public TO anon, authenticated;
