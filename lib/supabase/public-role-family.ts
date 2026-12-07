import "server-only";

import { isValidCareerGuideTimestamp } from "@/lib/career-guides";
import { isUuid } from "@/lib/role-families";
import { supabase } from "@/lib/supabase/client";

export type PublicRoleFamilyContext = {
  id: string;
  name: string;
  careerGuides: Array<{ slug: string; title: string; shortDescription: string }>;
  careerGuideCount: number;
};

type QueryError = { message: string } | null;

function throwQueryError(context: string, error: QueryError): void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

/**
 * Loads the exact assigned family and up to three publicly publishable guides.
 * The guide query uses the same published/date filters as public guide reads;
 * the database publication constraint and RLS enforce public visibility.
 */
export async function fetchPublicRoleFamilyContext(
  roleFamilyId: string | null | undefined,
): Promise<PublicRoleFamilyContext | null> {
  if (!isUuid(roleFamilyId)) return null;
  if (!supabase) throw new Error("Supabase public environment variables are not configured.");

  const { data: familyData, error: familyError } = await supabase
    .from("role_families")
    .select("id, name")
    .eq("id", roleFamilyId)
    .maybeSingle();

  throwQueryError("Unable to load the job Role Family", familyError);
  if (familyData == null) return null;
  if (
    typeof familyData !== "object"
    || Array.isArray(familyData)
    || familyData.id !== roleFamilyId
    || typeof familyData.name !== "string"
    || !familyData.name.trim()
  ) {
    throw new Error("Unable to load the job Role Family: Supabase returned an invalid record.");
  }

  const { data: guideRows, error: guideError, count: guideCount } = await supabase
    .from("career_guides")
    .select("id, slug, title, short_description, role_family_id, publication_status, published_at", { count: "exact" })
    .eq("role_family_id", roleFamilyId)
    .eq("publication_status", "published")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(3);

  throwQueryError("Unable to load the Role Family Career Guides", guideError);
  if (!Array.isArray(guideRows)) {
    throw new Error("Unable to load the Role Family Career Guides: Supabase returned no list data.");
  }

  if (!Number.isInteger(guideCount) || (guideCount as number) < 0) {
    throw new Error("Unable to load the Role Family Career Guides: Supabase returned an invalid count.");
  }

  const careerGuides = (guideRows as unknown[]).map((guideRow) => {
    if (typeof guideRow !== "object" || guideRow === null || Array.isArray(guideRow)) {
      throw new Error("Unable to load the Role Family Career Guides: Supabase returned an invalid record.");
    }
    const guide = guideRow as Record<string, unknown>;
    if (
      guide.role_family_id !== roleFamilyId
      || guide.publication_status !== "published"
      || !isValidCareerGuideTimestamp(guide.published_at)
      || !isUuid(guide.id)
      || typeof guide.slug !== "string"
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(guide.slug)
      || typeof guide.title !== "string"
      || !guide.title.trim()
      || typeof guide.short_description !== "string"
      || !guide.short_description.trim()
    ) {
      throw new Error("Unable to load the Role Family Career Guides: Supabase returned an invalid record.");
    }

    return {
      slug: guide.slug,
      title: guide.title.trim(),
      shortDescription: guide.short_description.trim(),
    };
  });

  return {
    id: roleFamilyId,
    name: familyData.name.trim(),
    careerGuides,
    careerGuideCount: guideCount as number,
  };
}
