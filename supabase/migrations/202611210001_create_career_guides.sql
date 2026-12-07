-- Career Guides content system and optional job association.
-- Existing jobs are left unchanged; career_guide_id is nullable.

CREATE TABLE public.career_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  role_family text NOT NULL UNIQUE,
  short_description text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  content_version integer NOT NULL DEFAULT 1,
  publication_status text NOT NULL DEFAULT 'draft',
  meta_title text NULL,
  meta_description text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz NULL,

  CONSTRAINT career_guides_slug_format
    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT career_guides_role_family_format
    CHECK (role_family ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT career_guides_content_object
    CHECK (jsonb_typeof(content) = 'object'),
  CONSTRAINT career_guides_content_version_positive
    CHECK (content_version > 0),
  CONSTRAINT career_guides_publication_status_valid
    CHECK (publication_status IN ('draft', 'published')),
  CONSTRAINT career_guides_publish_ready
    CHECK (
      publication_status <> 'published'
      OR (
        published_at IS NOT NULL
        AND NULLIF(BTRIM(short_description), '') IS NOT NULL
        AND NULLIF(BTRIM(content ->> 'role_overview'), '') IS NOT NULL
      )
    )
);

CREATE INDEX career_guides_published_updated_idx
  ON public.career_guides (updated_at DESC)
  WHERE publication_status = 'published';

ALTER TABLE public.jobs
  ADD COLUMN career_guide_id uuid NULL
  REFERENCES public.career_guides(id) ON DELETE SET NULL;

CREATE INDEX jobs_career_guide_id_idx
  ON public.jobs (career_guide_id)
  WHERE career_guide_id IS NOT NULL;

ALTER TABLE public.career_guides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.career_guides FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.career_guides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.career_guides TO authenticated;

CREATE POLICY career_guides_read_published
  ON public.career_guides
  FOR SELECT
  TO anon, authenticated
  USING (
    publication_status = 'published'
    AND published_at IS NOT NULL
  );

CREATE POLICY career_guides_admin_manage
  ON public.career_guides
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users AS admin
      WHERE admin.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.admin_users AS admin
      WHERE admin.id = auth.uid()
    )
  );
