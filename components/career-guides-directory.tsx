"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  filterCareerGuideDirectoryEntries,
  parseCareerGuideDirectoryFilters,
  splitCareerGuideRoleFamilies,
  updateCareerGuideDirectoryParams,
  type CareerGuideDirectoryGuide,
  type CareerGuideDirectoryRoleFamily,
} from "@/lib/career-guide-directory";

type Props = {
  guides: CareerGuideDirectoryGuide[];
  roleFamilies: CareerGuideDirectoryRoleFamily[];
};

type GuideGroup = {
  key: string;
  name: string;
  guides: CareerGuideDirectoryGuide[];
  roleFamilyId: string | null;
};

const PREVIEW_GUIDE_COUNT = 3;
const ROLE_FAMILY_HEADER_COLORS = ["bg-forest", "bg-[#733514]", "bg-sage", "bg-charcoal"];

function writeDirectoryUrl(
  pathname: string,
  params: URLSearchParams,
  method: "pushState" | "replaceState",
) {
  const search = params.toString();
  const nextUrl = `${pathname}${search ? `?${search}` : ""}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl !== currentUrl) window.history[method](window.history.state, "", nextUrl);
}

function groupGuides(
  guides: readonly CareerGuideDirectoryGuide[],
  roleFamilies: readonly CareerGuideDirectoryRoleFamily[],
): GuideGroup[] {
  const groupsById = new Map<string, GuideGroup>();
  for (const guide of guides) {
    const roleFamilyId = guide.role_family_id;
    const key = roleFamilyId ?? "unassigned";
    const name = guide.role_family_name?.trim() || "Other guides";
    const existing = groupsById.get(key);
    if (existing) existing.guides.push(guide);
    else groupsById.set(key, { key, name, guides: [guide], roleFamilyId });
  }

  const familyOrder = new Map(roleFamilies.map((family, index) => [family.id, index]));
  return [...groupsById.values()].sort((left, right) => {
    if (left.roleFamilyId && right.roleFamilyId) {
      const leftOrder = familyOrder.get(left.roleFamilyId);
      const rightOrder = familyOrder.get(right.roleFamilyId);
      if (leftOrder !== undefined || rightOrder !== undefined) {
        return (leftOrder ?? Number.MAX_SAFE_INTEGER) - (rightOrder ?? Number.MAX_SAFE_INTEGER);
      }
    }
    if (left.roleFamilyId && !right.roleFamilyId) return -1;
    if (!left.roleFamilyId && right.roleFamilyId) return 1;
    return left.name.localeCompare(right.name, "en");
  });
}

export function CareerGuidesDirectory({ guides, roleFamilies }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeRoleFamilyIds = useMemo(
    () => new Set(roleFamilies.filter((family) => family.is_active).map((family) => family.id)),
    [roleFamilies],
  );
  const activeFamilyKey = useMemo(
    () => [...activeRoleFamilyIds].sort().join(","),
    [activeRoleFamilyIds],
  );
  const queryString = searchParams.toString();
  const initialFilters = parseCareerGuideDirectoryFilters(
    new URLSearchParams(queryString),
    activeRoleFamilyIds,
  );
  const urlStateKey = `${queryString}\u0000${activeFamilyKey}`;
  const [directoryState, setDirectoryState] = useState({
    query: initialFilters.query,
    roleFamilyId: initialFilters.roleFamilyId,
    urlStateKey,
  });
  if (directoryState.urlStateKey !== urlStateKey) {
    const filters = parseCareerGuideDirectoryFilters(new URLSearchParams(queryString), activeRoleFamilyIds);
    setDirectoryState({ ...filters, urlStateKey });
  }
  const { query, roleFamilyId } = directoryState;
  const userEditedSearch = useRef(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());

  // Keep the existing debounced URL updates so search history does not grow for
  // every keystroke, while browser Back/Forward still restores filter state.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = new URLSearchParams(window.location.search);
      const next = updateCareerGuideDirectoryParams(current, { query, roleFamilyId }, activeRoleFamilyIds);
      const method = userEditedSearch.current ? "pushState" : "replaceState";
      writeDirectoryUrl(pathname, next, method);
      userEditedSearch.current = false;
    }, 350);

    return () => window.clearTimeout(timer);
  }, [activeFamilyKey, activeRoleFamilyIds, pathname, query, roleFamilyId]);

  const visibleGuides = useMemo(
    () => filterCareerGuideDirectoryEntries(guides, { query, roleFamilyId }),
    [guides, query, roleFamilyId],
  );
  const groups = useMemo(() => groupGuides(visibleGuides, roleFamilies), [roleFamilies, visibleGuides]);
  const familyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const guide of guides) {
      if (guide.role_family_id) counts.set(guide.role_family_id, (counts.get(guide.role_family_id) ?? 0) + 1);
    }
    return counts;
  }, [guides]);
  const filterFamilies = useMemo(
    () => roleFamilies.filter((family) => family.is_active && (familyCounts.get(family.id) ?? 0) > 0),
    [familyCounts, roleFamilies],
  );
  const { visible: visibleFilterFamilies, more: moreFilterFamilies } = useMemo(
    () => splitCareerGuideRoleFamilies(filterFamilies),
    [filterFamilies],
  );
  const [moreFamiliesOpen, setMoreFamiliesOpen] = useState(false);
  const [moreFamiliesManuallyClosed, setMoreFamiliesManuallyClosed] = useState(false);
  const selectedFamilyIsInMore = moreFilterFamilies.some((family) => family.id === roleFamilyId);
  const showMoreFamilies = moreFamiliesOpen || (selectedFamilyIsInMore && !moreFamiliesManuallyClosed);
  const familyGroupCount = groups.filter((group) => group.roleFamilyId !== null).length;

  const updateUrlImmediately = useCallback((nextQuery: string, nextRoleFamilyId: string | null) => {
    userEditedSearch.current = false;
    const current = new URLSearchParams(window.location.search);
    const next = updateCareerGuideDirectoryParams(
      current,
      { query: nextQuery, roleFamilyId: nextRoleFamilyId },
      activeRoleFamilyIds,
    );
    writeDirectoryUrl(pathname, next, "pushState");
  }, [activeRoleFamilyIds, pathname]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateUrlImmediately(query, roleFamilyId);
  }

  function clearFilters() {
    setDirectoryState((current) => ({ ...current, query: "", roleFamilyId: null }));
    updateUrlImmediately("", null);
  }

  function toggleGroup(groupKey: string) {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  }

  function selectRoleFamily(nextRoleFamilyId: string | null) {
    setDirectoryState((current) => ({ ...current, roleFamilyId: nextRoleFamilyId }));
    updateUrlImmediately(query, nextRoleFamilyId);
  }

  function renderRoleFamilyChip(family: CareerGuideDirectoryRoleFamily) {
    const count = familyCounts.get(family.id) ?? 0;
    const isActive = roleFamilyId === family.id;
    return (
      <button
        key={family.id}
        type="button"
        aria-pressed={isActive}
        onClick={() => selectRoleFamily(isActive ? null : family.id)}
        className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:px-3.5 sm:text-xs ${isActive
          ? "border-forest bg-forest font-semibold text-white"
          : "border-[#9eafa4] bg-white text-forest hover:bg-sage-light"
          }`}
      >
        <span className="font-semibold">{family.name}</span>
        <span className={isActive ? "text-white/75" : "text-charcoal-muted"}>{count}</span>
      </button>
    );
  }

  return (
    <>
      <section
        aria-label="Search and filter Career Guides"
        className="relative z-10 -mt-8 rounded-xl border border-sand bg-[#fdfbf7] p-4 shadow-elevated sm:-mt-10 sm:p-5 lg:p-6"
      >
        <form onSubmit={submitSearch}>
          <label htmlFor="career-guide-title-search" className="mb-1 block text-[10px] font-medium text-charcoal-muted sm:text-[11px]">
            Search guide titles or Role Families
          </label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              id="career-guide-title-search"
              type="search"
              value={query}
              onChange={(event) => {
                userEditedSearch.current = true;
                setDirectoryState((current) => ({ ...current, query: event.target.value }));
              }}
              placeholder="Search guide titles or Role Families"
              className="h-11 w-full rounded-md border border-sand bg-white pl-10 pr-10 text-xs text-charcoal outline-none transition focus:border-forest focus:ring-1 focus:ring-forest sm:text-sm"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear title search"
                onClick={() => {
                  setDirectoryState((current) => ({ ...current, query: "" }));
                  updateUrlImmediately("", roleFamilyId);
                }}
                className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-charcoal-muted transition-colors hover:bg-sand-light hover:text-charcoal focus-visible:outline-2 focus-visible:outline-forest"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </form>

        <div className="mt-3 sm:mt-4">
          <h2 className="mb-2 text-[10px] font-medium text-charcoal-muted sm:text-[11px]">Filter by Role Family</h2>
          <div role="group" aria-label="Role Family filters" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-pressed={roleFamilyId === null}
              onClick={() => {
                setDirectoryState((current) => ({ ...current, roleFamilyId: null }));
                updateUrlImmediately(query, null);
              }}
              className={`min-h-8 shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:px-3.5 sm:text-xs ${roleFamilyId === null
                ? "border-forest bg-forest text-white"
                : "border-[#9eafa4] bg-white text-forest hover:bg-sage-light"
                }`}
            >
              All Role Families
            </button>
            {visibleFilterFamilies.map(renderRoleFamilyChip)}
            {moreFilterFamilies.length > 0 ? (
              <button
                type="button"
                aria-expanded={showMoreFamilies}
                aria-controls="career-guide-more-role-families"
                onClick={() => {
                  setMoreFamiliesManuallyClosed(showMoreFamilies);
                  setMoreFamiliesOpen(!showMoreFamilies);
                }}
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-[#9eafa4] px-3 py-1.5 text-[11px] font-medium text-charcoal transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:px-3.5 sm:text-xs ${selectedFamilyIsInMore ? "border-forest bg-sage-light text-forest" : "bg-transparent"}`}
              >
                More role families ({moreFilterFamilies.length})
                <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform ${showMoreFamilies ? "rotate-180" : ""}`} />
              </button>
            ) : null}
          </div>
          {showMoreFamilies ? (
            <div id="career-guide-more-role-families" role="group" aria-label="More Role Families" className="mt-2 flex flex-wrap gap-1.5 rounded-lg border border-sand bg-white p-2 sm:gap-2 sm:p-3">
              {moreFilterFamilies.map(renderRoleFamilyChip)}
            </div>
          ) : null}
        </div>
      </section>

      {visibleGuides.length > 0 ? (
        <>
          <p className="mb-4 mt-5 text-xs text-charcoal-muted sm:mt-6 sm:text-sm ml-1" aria-live="polite">
            {visibleGuides.length} {visibleGuides.length === 1 ? "guide" : "guides"} in {familyGroupCount} {familyGroupCount === 1 ? "role family" : "role families"}
          </p>
          <div className="space-y-5 sm:space-y-6">
            {groups.map((group, groupIndex) => {
              const expanded = expandedGroups.has(group.key);
              const displayedGuides = expanded ? group.guides : group.guides.slice(0, PREVIEW_GUIDE_COUNT);
              const headerColor = ROLE_FAMILY_HEADER_COLORS[groupIndex % ROLE_FAMILY_HEADER_COLORS.length];
              return (
                <section key={group.key} className="overflow-hidden rounded-xl border border-sand bg-[#fdfbf7] shadow-paper" aria-label={`${group.name} Career Guides`}>
                  <header className={`${headerColor} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-white sm:px-5 sm:py-4`}>
                    <h2 className="min-w-0 flex-1 break-words font-serif text-lg font-medium leading-tight sm:text-xl lg:text-2xl">
                      {group.name}
                    </h2>
                    <p className="shrink-0 text-[11px] font-medium text-white/85 sm:text-xs">
                      {group.guides.length} {group.guides.length === 1 ? "guide" : "guides"}
                    </p>
                  </header>

                  <ul className="divide-y divide-sand">
                    {displayedGuides.map((guide) => {
                      const titleText = guide.title.trim();
                      const descriptionText = guide.short_description.trim();
                      return (
                        <li key={guide.id}>
                          <Link
                            href={`/career-guides/${encodeURIComponent(guide.slug)}`}
                            aria-label={`Read ${titleText || "career guide"}`}
                            className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-forest"
                          >
                          <article className="flex cursor-pointer flex-col gap-3 px-4 py-4 transition-colors group-hover:bg-white sm:px-5 sm:py-5 md:flex-row md:items-center md:justify-between md:gap-6">
                            <div className="min-w-0 flex-1">
                              {titleText ? (
                                <h3 className="font-serif text-base font-semibold leading-snug text-forest group-hover:underline sm:text-lg">
                                  {titleText}
                                </h3>
                              ) : null}
                              {descriptionText ? (
                                <p className={`${titleText ? "mt-1.5" : ""} max-w-5xl text-xs leading-5 text-charcoal-muted sm:text-sm sm:leading-6`}>
                                  {descriptionText}
                                </p>
                              ) : null}
                            </div>
                            <span className="inline-flex min-h-8 shrink-0 items-center self-start text-xs font-semibold text-forest underline decoration-1 underline-offset-2 transition-colors group-hover:text-forest-light md:self-center sm:text-sm">
                              Read guide <span className="ml-1" aria-hidden="true">→</span>
                            </span>
                          </article>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  {group.guides.length > PREVIEW_GUIDE_COUNT ? (
                    <div className="border-t border-sand bg-sand-light/70 px-4 py-3 sm:px-5">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => toggleGroup(group.key)}
                        className="inline-flex min-h-8 items-center text-xs font-semibold text-forest underline decoration-1 underline-offset-2 hover:text-forest-light focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest sm:text-sm"
                      >
                        {expanded ? "Show fewer guides" : `View all ${group.guides.length} ${group.name} guides`}
                        <span className="ml-1" aria-hidden="true">{expanded ? "↑" : "→"}</span>
                      </button>
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </>
      ) : guides.length === 0 ? (
        <section className="mb-8 mt-5 rounded-xl border border-sand bg-white p-4 sm:mb-10 sm:mt-6 sm:p-5" aria-labelledby="guides-empty-heading">
          <h2 id="guides-empty-heading" className="font-serif text-lg font-medium text-forest sm:text-xl">No career guides are published yet</h2>
          <p className="mt-1.5 text-xs leading-5 text-charcoal-muted sm:text-sm sm:leading-6">Please check back later for role-specific career guidance.</p>
        </section>
      ) : (
        <section className="mb-8 mt-5 rounded-xl border border-sand bg-white p-4 sm:mb-10 sm:mt-6 sm:p-5" aria-labelledby="guides-filter-empty-heading">
          <h2 id="guides-filter-empty-heading" className="font-serif text-lg font-medium text-forest sm:text-xl">No career guides match your search or filters</h2>
          <p className="mt-1.5 text-xs leading-5 text-charcoal-muted sm:text-sm sm:leading-6">Try a different title or choose another Role Family.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 inline-flex min-h-9 items-center rounded-md bg-forest px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-forest-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:text-sm"
          >
            Clear search and filters
          </button>
        </section>
      )}
    </>
  );
}
