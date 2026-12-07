-- Add optional practical_work publication validation without changing existing requirements.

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
  v_role_overview jsonb;
  v_item jsonb;
  v_nested jsonb;
  v_key text;
  v_count integer;
  v_item_count integer;
  v_projects_valid boolean := false;
  v_work_valid boolean := false;
  v_required_top_level_keys CONSTANT text[] := ARRAY[
    'id', 'title', 'slug', 'role_family_id', 'role_family', 'short_description', 'content',
    'content_version', 'publication_status', 'meta_title', 'meta_description',
    'created_at', 'updated_at', 'published_at'
  ];
  v_allowed_top_level_keys CONSTANT text[] := ARRAY[
    'id', 'title', 'slug', 'role_family', 'short_description', 'content',
    'content_version', 'publication_status', 'meta_title', 'meta_description',
    'created_at', 'updated_at', 'published_at', 'role_family_id'
  ];
  v_content_keys CONSTANT text[] := ARRAY[
    'role_overview', 'skills_required', 'skills_required_tip',
    'programming_languages_and_tools', 'core_concepts',
    'practical_projects', 'practical_projects_tip', 'practical_work',
    'interview_preparation', 'interview_questions',
    'resume_preparation', 'resume_preparation_tip',
    'learning_roadmap', 'interview_checklist',
    'recommended_resources', 'career_growth', 'final_advice'
  ];
BEGIN
  IF NOT public.career_guide_json_has_only_keys(p_guide, v_allowed_top_level_keys)
     OR NOT (p_guide ?& v_required_top_level_keys) THEN
    RETURN false;
  END IF;

  IF pg_catalog.jsonb_typeof(p_guide -> 'id') IS DISTINCT FROM 'string'
     OR (p_guide ->> 'id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     OR NOT public.career_guide_json_nonempty_string(p_guide -> 'title')
     OR pg_catalog.jsonb_typeof(p_guide -> 'slug') IS DISTINCT FROM 'string'
     OR (p_guide ->> 'slug') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     OR (
       pg_catalog.jsonb_typeof(p_guide -> 'role_family_id') IS DISTINCT FROM 'null'
       AND (
         pg_catalog.jsonb_typeof(p_guide -> 'role_family_id') IS DISTINCT FROM 'string'
         OR (p_guide ->> 'role_family_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       )
     )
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
  IF NOT public.career_guide_json_has_only_keys(v_content, v_content_keys) THEN
    RETURN false;
  END IF;

  -- Role Overview: optional introduction and at least one complete subsection.
  IF NOT (v_content ? 'role_overview')
     OR pg_catalog.jsonb_typeof(v_content -> 'role_overview') IS DISTINCT FROM 'object' THEN
    RETURN false;
  END IF;
  v_role_overview := v_content -> 'role_overview';
  IF NOT public.career_guide_json_has_only_keys(v_role_overview, ARRAY['introduction', 'subsections'])
     OR (v_role_overview ? 'introduction'
         AND pg_catalog.jsonb_typeof(v_role_overview -> 'introduction') IS DISTINCT FROM 'string')
     OR NOT (v_role_overview ? 'subsections')
     OR pg_catalog.jsonb_typeof(v_role_overview -> 'subsections') IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(v_role_overview -> 'subsections') AS entry(value)
  LOOP
    IF NOT public.career_guide_json_has_only_keys(v_item, ARRAY['title', 'description'])
       OR NOT (v_item ?& ARRAY['title', 'description'])
       OR pg_catalog.jsonb_typeof(v_item -> 'title') IS DISTINCT FROM 'string'
       OR pg_catalog.jsonb_typeof(v_item -> 'description') IS DISTINCT FROM 'string'
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'title')
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'description') THEN
      RETURN false;
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count < 1 THEN
    RETURN false;
  END IF;

  -- Optional tips: must be string when present.
  FOREACH v_key IN ARRAY ARRAY['skills_required_tip', 'practical_projects_tip', 'resume_preparation_tip'] LOOP
    IF v_content ? v_key AND pg_catalog.jsonb_typeof(v_content -> v_key) IS DISTINCT FROM 'string' THEN
      RETURN false;
    END IF;
  END LOOP;

  -- Skills Required: every group is complete and the combined skill count is at least three.
  IF NOT (v_content ? 'skills_required')
     OR pg_catalog.jsonb_typeof(v_content -> 'skills_required') IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOR v_group IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(v_content -> 'skills_required') AS entry(value)
  LOOP
    IF NOT public.career_guide_json_has_only_keys(v_group, ARRAY['category', 'skills'])
       OR NOT (v_group ?& ARRAY['category', 'skills'])
       OR pg_catalog.jsonb_typeof(v_group -> 'category') IS DISTINCT FROM 'string'
       OR NOT public.career_guide_json_nonempty_string(v_group -> 'category')
       OR NOT public.career_guide_json_string_array_valid(v_group -> 'skills', false, 1) THEN
      RETURN false;
    END IF;
    SELECT pg_catalog.jsonb_array_length(v_group -> 'skills')
    INTO v_item_count;
    v_count := v_count + v_item_count;
  END LOOP;
  IF v_count < 3 THEN
    RETURN false;
  END IF;

  IF NOT (v_content ? 'core_concepts')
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

  -- Practical Projects is optional. If supplied, validate every item; two complete items make it a valid alternative.
  IF v_content ? 'practical_projects' THEN
    IF pg_catalog.jsonb_typeof(v_content -> 'practical_projects') IS DISTINCT FROM 'array' THEN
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
    v_projects_valid := true;
  END IF;

  -- Optional Practical Work: when present, require a titled section and at least two complete items.
  IF v_content ? 'practical_work' THEN
    IF pg_catalog.jsonb_typeof(v_content -> 'practical_work') IS DISTINCT FROM 'object' THEN
      RETURN false;
    END IF;
    v_nested := v_content -> 'practical_work';
    IF NOT public.career_guide_json_has_only_keys(v_nested, ARRAY['title', 'description', 'items'])
       OR NOT public.career_guide_json_nonempty_string(v_nested -> 'title')
       OR (v_nested ? 'description'
           AND pg_catalog.jsonb_typeof(v_nested -> 'description') IS DISTINCT FROM 'string')
       OR NOT (v_nested ? 'items')
       OR pg_catalog.jsonb_typeof(v_nested -> 'items') IS DISTINCT FROM 'array' THEN
      RETURN false;
    END IF;
    v_count := 0;
    FOR v_item IN
      SELECT entry.value
      FROM pg_catalog.jsonb_array_elements(v_nested -> 'items') AS entry(value)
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
    v_work_valid := true;
  END IF;

  IF NOT v_projects_valid AND NOT v_work_valid THEN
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

  -- 7. How to Prepare for Interviews (interview_checklist: >= 1 non-empty item)
  IF NOT (v_content ? 'interview_checklist')
     OR NOT public.career_guide_json_string_array_valid(v_content -> 'interview_checklist', false, 1) THEN
    RETURN false;
  END IF;

  -- 8. Recommended Learning Resources (recommended_resources: >= 1 valid resource)
  IF NOT (v_content ? 'recommended_resources')
     OR pg_catalog.jsonb_typeof(v_content -> 'recommended_resources') IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  v_count := 0;
  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(v_content -> 'recommended_resources') AS entry(value)
  LOOP
    IF NOT public.career_guide_json_has_only_keys(v_item, ARRAY['name', 'description', 'url', 'category'])
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'name')
       OR NOT public.career_guide_json_nonempty_string(v_item -> 'description')
       OR pg_catalog.jsonb_typeof(v_item -> 'url') IS DISTINCT FROM 'string'
        OR NOT (v_item ->> 'url') ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$' THEN
      RETURN false;
    END IF;
    IF v_item ? 'category'
       AND pg_catalog.jsonb_typeof(v_item -> 'category') IS DISTINCT FROM 'string' THEN
      RETURN false;
    END IF;
    v_count := v_count + 1;
  END LOOP;
  IF v_count < 1 THEN
    RETURN false;
  END IF;

  -- 9. Career Growth Opportunities (career_growth: introduction, paths >= 1, quick_advice)
  IF NOT (v_content ? 'career_growth')
     OR pg_catalog.jsonb_typeof(v_content -> 'career_growth') IS DISTINCT FROM 'object' THEN
    RETURN false;
  END IF;
  v_nested := v_content -> 'career_growth';
  IF NOT public.career_guide_json_has_only_keys(v_nested, ARRAY['introduction', 'paths', 'quick_advice'])
     OR NOT public.career_guide_json_nonempty_string(v_nested -> 'introduction')
     OR NOT (v_nested ? 'paths')
     OR NOT public.career_guide_json_string_array_valid(v_nested -> 'paths', false, 1)
     OR NOT public.career_guide_json_nonempty_string(v_nested -> 'quick_advice') THEN
    RETURN false;
  END IF;

  -- 10. Final Advice (final_advice: non-empty string)
  IF NOT (v_content ? 'final_advice')
     OR NOT public.career_guide_json_nonempty_string(v_content -> 'final_advice') THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$function$;

COMMENT ON FUNCTION public.career_guide_is_publication_ready(jsonb) IS
  'Validates the current Career Guide content structure and publication requirements.';
