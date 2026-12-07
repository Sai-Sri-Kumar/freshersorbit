import type { CareerGuideDirectoryEntry } from "@/lib/career-guides";

export type CareerGuideDirectoryGuide = CareerGuideDirectoryEntry & {
  role_family_id: string | null;
  role_family_name: string | null;
};

export type CareerGuideDirectoryRoleFamily = {
  id: string;
  name: string;
  is_active: boolean;
  display_order: number;
};

export type CareerGuideDirectoryFilters = {
  query: string;
  roleFamilyId: string | null;
};

export const VISIBLE_CAREER_GUIDE_ROLE_FAMILY_LIMIT = 6;

export function splitCareerGuideRoleFamilies<T>(families: readonly T[], visibleLimit = VISIBLE_CAREER_GUIDE_ROLE_FAMILY_LIMIT) {
  const limit = Number.isInteger(visibleLimit) && visibleLimit >= 0
    ? visibleLimit
    : VISIBLE_CAREER_GUIDE_ROLE_FAMILY_LIMIT;
  return {
    visible: families.slice(0, limit),
    more: families.slice(limit),
  };
}

export function parseCareerGuideDirectoryFilters(
  params: URLSearchParams,
  activeRoleFamilyIds: ReadonlySet<string>,
): CareerGuideDirectoryFilters {
  const requestedRoleFamily = params.get("role_family");
  return {
    query: (params.get("q") ?? "").trim(),
    roleFamilyId: requestedRoleFamily && activeRoleFamilyIds.has(requestedRoleFamily)
      ? requestedRoleFamily
      : null,
  };
}

export function filterCareerGuideDirectoryEntries<T extends CareerGuideDirectoryGuide>(
  guides: readonly T[],
  filters: CareerGuideDirectoryFilters,
): T[] {
  const query = filters.query.trim().toLocaleLowerCase("en");
  return guides.filter((guide) => (
    (!filters.roleFamilyId || guide.role_family_id === filters.roleFamilyId)
    && (!query || guide.title.toLocaleLowerCase("en").includes(query)
      || (guide.role_family_name ?? "").toLocaleLowerCase("en").includes(query))
  ));
}

/** Updates only Career Guides directory parameters, preserving unrelated query state. */
export function updateCareerGuideDirectoryParams(
  current: URLSearchParams,
  filters: CareerGuideDirectoryFilters,
  activeRoleFamilyIds: ReadonlySet<string>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  const query = filters.query.trim();
  const roleFamilyId = filters.roleFamilyId && activeRoleFamilyIds.has(filters.roleFamilyId)
    ? filters.roleFamilyId
    : null;

  if (query) next.set("q", query);
  else next.delete("q");

  if (roleFamilyId) next.set("role_family", roleFamilyId);
  else next.delete("role_family");

  return next;
}
