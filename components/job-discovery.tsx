"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  parseEmploymentTypeUrl,
  PUBLIC_JOBS_PAGE_SIZE,
  syncEmploymentTypeSearchParam,
  type PublicListing,
} from "@/lib/public-listings";
import { JobCard } from "@/components/job-card";
import { CustomSelect } from "@/components/ui/custom-select";
import type { JobDiscoveryFilters, PublicJobsPage } from "@/lib/supabase/client";
import { getRoleFamily, parseRoleFamilyFilter } from "@/lib/role-matching";

const LOCATION_FILTERS = ["bengaluru", "hyderabad", "chennai", "pune", "vijayawada", "remote"] as const;

function normalizeLocationFilter(value: string | null) {
  const normalized = value?.toLowerCase() ?? "";
  return LOCATION_FILTERS.includes(normalized as (typeof LOCATION_FILTERS)[number]) ? normalized : "all";
}

async function fetchJobPage(filters: JobDiscoveryFilters, offset: number) {
  const { fetchPublicJobsPage } = await import("@/lib/supabase/client");
  return fetchPublicJobsPage(filters, offset);
}

type JobDiscoveryContextType = {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  locationFilter: string;
  setLocationFilter: (location: string) => void;
  employmentTypeFilter: "all" | PublicListing["employmentType"];
  setEmploymentTypeFilter: (employmentType: "all" | PublicListing["employmentType"]) => void;
  activeFilter: string;
  setActiveFilter: (filter: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  roleFamilyId: string | null;
  recommendationSourceSlug?: string;
  resetFilters: () => void;
  isFiltered: boolean;
  filteredListings: PublicListing[];
  totalCount: number;
  isLoading: boolean;
  hasLoadError: boolean;
  loadMore: () => Promise<void>;
  retryInitialLoad: () => void;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMoreError: boolean;
};

const JobDiscoveryContext = createContext<JobDiscoveryContextType | null>(null);

export function useJobDiscovery() {
  const context = useContext(JobDiscoveryContext);
  if (!context) {
    throw new Error("useJobDiscovery must be used within a JobDiscoveryProvider");
  }
  return context;
}

export function JobDiscoveryProvider({
  children,
  roleFamilyId = null,
  recommendationSourceSlug,
  initialSearchQuery = "",
  initialLocationFilter = "all",
  initialEmploymentTypeFilter = "all",
  initialActiveFilter = "All Roles",
  initialSortBy = "newest",
  initialPage = null,
  initialQueryKey = "",
  initialLoadError = false,
}: {
  children: React.ReactNode;
  roleFamilyId?: string | null;
  recommendationSourceSlug?: string;
  initialSearchQuery?: string;
  initialLocationFilter?: string;
  initialEmploymentTypeFilter?: "all" | PublicListing["employmentType"];
  initialActiveFilter?: string;
  initialSortBy?: string;
  initialPage?: PublicJobsPage | null;
  initialQueryKey?: string;
  initialLoadError?: boolean;
}) {
  // The browser holds only the requested page window; all filtering and sorting is applied by Supabase.
  const [listings, setListings] = useState<PublicListing[]>(() => initialPage?.jobs ?? []);
  const [isLoading, setIsLoading] = useState(!initialPage && !initialLoadError);
  const [hasLoadError, setHasLoadError] = useState(initialLoadError);
  const [loadingMoreQueryKey, setLoadingMoreQueryKey] = useState("");
  const [hasMore, setHasMore] = useState(Boolean(initialPage && initialPage.jobs.length < initialPage.count));
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [totalCount, setTotalCount] = useState(initialPage?.count ?? 0);
  const [nextOffset, setNextOffset] = useState(initialPage?.jobs.length ?? 0);
  const [loadedQueryKey, setLoadedQueryKey] = useState(initialPage || initialLoadError ? initialQueryKey : "");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const requestIdRef = useRef(0);
  const loadMoreLockRef = useRef<number | null>(null);
  const initialSeedQueryKeyRef = useRef(initialPage || initialLoadError ? initialQueryKey : "");
  const initialSeedInvalidatedRef = useRef(false);

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [locationFilter, setLocationFilter] = useState(initialLocationFilter);
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState<"all" | PublicListing["employmentType"]>(initialEmploymentTypeFilter);
  const [activeFilter, setActiveFilter] = useState(initialActiveFilter);
  const [selectedRoleFamilyId, setSelectedRoleFamilyId] = useState<string | null>(roleFamilyId);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const lastUrlParamsRef = useRef(searchParams.toString());
  const pendingUrlStateRef = useRef("");

  // Keep URL-driven state in sync when a user opens, refreshes, or navigates
  // through a shared search/filter URL. Compare individual parameters so
  // unrelated local filters are not reset when another parameter changes.
  useEffect(() => {
    if (pathname !== "/") return;
    const previous = new URLSearchParams(lastUrlParamsRef.current);
    const current = new URLSearchParams(searchParams.toString());
    const currentSerialized = current.toString();
    const previousQuery = previous.get("q") ?? "";
    const currentQuery = current.get("q") ?? "";
    if (previousQuery !== currentQuery) setSearchQuery(currentQuery.trim());

    const previousEmployment = previous.get("employment_type") ?? "";
    const currentEmployment = current.get("employment_type") ?? "";
    if (previousEmployment !== currentEmployment) {
      setEmploymentTypeFilter(parseEmploymentTypeUrl(currentEmployment));
    }

    const previousRemote = previous.get("remote") === "true";
    const currentRemote = current.get("remote") === "true";
    const previousCategory = previous.get("category") ?? "";
    const currentCategory = current.get("category") ?? "";
    if (previousRemote !== currentRemote || previousCategory !== currentCategory) {
      setActiveFilter(currentRemote
        ? "Remote Entry"
        : currentCategory === "non-it" ? "Non IT" : currentCategory === "it-software" ? "IT & Software" : "All Roles");
    }

    const previousLocation = previous.get("location") ?? "";
    const currentLocation = current.get("location") ?? "";
    if (previousLocation !== currentLocation) setLocationFilter(normalizeLocationFilter(currentLocation));

    const previousRole = previous.get("role") ?? "";
    const currentRole = current.get("role") ?? "";
    if (previousRole !== currentRole) setSelectedRoleFamilyId(parseRoleFamilyFilter(currentRole));

    if (previousQuery !== currentQuery || previousEmployment !== currentEmployment || previousRemote !== currentRemote
      || previousCategory !== currentCategory
      || previousLocation !== currentLocation || previousRole !== currentRole) {
      pendingUrlStateRef.current = currentSerialized;
    }
    lastUrlParamsRef.current = current.toString();
  }, [pathname, searchParams]);

  // Mirror supported discovery state into the URL without causing a route
  // reload or a second search implementation. Other query parameters survive.
  useEffect(() => {
    if (pathname !== "/") return;
    const params = new URLSearchParams(searchParams.toString());
    if (pendingUrlStateRef.current) {
      const urlQuery = (params.get("q") ?? "").trim();
      const urlEmployment = parseEmploymentTypeUrl(params.get("employment_type"));
      const urlRemote = params.get("remote") === "true";
      const urlCategory = params.get("category");
      const urlLocation = normalizeLocationFilter(params.get("location"));
      const urlRole = parseRoleFamilyFilter(params.get("role"));
      const stateMatchesUrl = urlQuery === searchQuery.trim()
        && urlEmployment === employmentTypeFilter
        && urlRemote === (activeFilter === "Remote Entry")
        && (urlCategory === "it-software") === (activeFilter === "IT & Software")
        && (urlCategory === "non-it") === (activeFilter === "Non IT")
        && urlLocation === locationFilter
        && urlRole === selectedRoleFamilyId;
      if (!stateMatchesUrl) return;
      pendingUrlStateRef.current = "";
    }
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) params.set("q", trimmedQuery);
    else params.delete("q");

    syncEmploymentTypeSearchParam(params, employmentTypeFilter);

    if (activeFilter === "Remote Entry") params.set("remote", "true");
    else params.delete("remote");

    if (activeFilter === "IT & Software") params.set("category", "it-software");
    else if (activeFilter === "Non IT") params.set("category", "non-it");
    else params.delete("category");

    if (locationFilter !== "all") params.set("location", locationFilter);
    else params.delete("location");

    if (selectedRoleFamilyId) params.set("role", selectedRoleFamilyId);
    else params.delete("role");

    const nextSearch = params.toString();
    if (nextSearch === searchParams.toString()) return;
    const hash = window.location.hash;
    const nextUrl = `${pathname}${nextSearch ? `?${nextSearch}` : ""}${hash}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [pathname, searchParams, searchQuery, locationFilter, employmentTypeFilter, activeFilter, selectedRoleFamilyId]);

  const queryFilters = useMemo<JobDiscoveryFilters>(() => ({
    searchQuery,
    locationFilter,
    employmentTypeFilter,
    activeFilter,
    sortBy,
    roleFamilyId: selectedRoleFamilyId,
    recommendationSourceSlug,
  }), [searchQuery, locationFilter, employmentTypeFilter, activeFilter, sortBy, selectedRoleFamilyId, recommendationSourceSlug]);
  const queryKey = useMemo(() => JSON.stringify(queryFilters), [queryFilters]);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const currentQueryKey = queryKey;
    loadMoreLockRef.current = null;

    // The server already fetched this exact query. Keep that seed in place
    // through hydration (including Strict Mode effect replays) instead of
    // sending the same request again from the browser.
    if (initialSeedQueryKeyRef.current === currentQueryKey
      && !initialSeedInvalidatedRef.current
      && refreshVersion === 0) {
      return () => {
        if (requestId === requestIdRef.current) requestIdRef.current += 1;
      };
    }

    if (initialSeedQueryKeyRef.current) initialSeedInvalidatedRef.current = true;

    fetchJobPage(queryFilters, 0)
      .then((page) => {
        if (requestId !== requestIdRef.current) return;
        setListings(page.jobs);
        setTotalCount(page.count);
        setNextOffset(page.jobs.length);
        setHasMore(page.jobs.length < page.count);
        setHasLoadError(false);
        setLoadMoreError(false);
        setLoadedQueryKey(currentQueryKey);
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current) return;
        console.error("Error loading jobs:", error);
        setListings([]);
        setTotalCount(0);
        setNextOffset(0);
        setHasMore(false);
        setHasLoadError(true);
        setLoadMoreError(false);
        setLoadedQueryKey(currentQueryKey);
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsLoading(false);
      });

    return () => {
      if (requestId === requestIdRef.current) requestIdRef.current += 1;
    };
  }, [queryKey, queryFilters, refreshVersion]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMoreQueryKey === queryKey || loadMoreLockRef.current !== null || loadedQueryKey !== queryKey) return;
    const requestId = requestIdRef.current;
    const currentQueryKey = queryKey;
    const offset = nextOffset;
    loadMoreLockRef.current = requestId;
    setLoadingMoreQueryKey(currentQueryKey);
    setLoadMoreError(false);
    try {
      const page = await fetchJobPage(queryFilters, offset);
      if (requestId !== requestIdRef.current) return;
      setListings((current) => {
        const knownIds = new Set(current.map((job) => job.id));
        return [...current, ...page.jobs.filter((job) => !knownIds.has(job.id))];
      });
      const next = offset + page.jobs.length;
      setNextOffset(next);
      setTotalCount(page.count);
      setHasMore(next < page.count);
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      console.error("Error loading more jobs:", error);
      setLoadMoreError(true);
    } finally {
      if (requestId === requestIdRef.current) setLoadingMoreQueryKey("");
      if (loadMoreLockRef.current === requestId) loadMoreLockRef.current = null;
    }
  }, [hasMore, loadingMoreQueryKey, loadedQueryKey, queryKey, nextOffset, queryFilters]);

  const retryInitialLoad = useCallback(() => {
    setIsLoading(true);
    setHasLoadError(false);
    setRefreshVersion((current) => current + 1);
  }, []);

  const isFiltered = useMemo(() => {
    return (
      searchQuery.trim().length > 0 ||
      locationFilter !== "all" ||
      (pathname === "/" && selectedRoleFamilyId !== null) ||
      employmentTypeFilter !== "all" ||
      activeFilter !== "All Roles"
    );
  }, [searchQuery, locationFilter, selectedRoleFamilyId, employmentTypeFilter, activeFilter, pathname]);

  const resetFilters = () => {
    setSearchQuery("");
    setLocationFilter("all");
    if (pathname === "/") setSelectedRoleFamilyId(null);
    setEmploymentTypeFilter("all");
    setActiveFilter("All Roles");
    setSortBy(recommendationSourceSlug ? "relevance" : "newest");
  };

  const isCurrentQueryLoaded = loadedQueryKey === queryKey;
  const displayedListings = isCurrentQueryLoaded ? listings : [];

  const value = {
    searchQuery,
    setSearchQuery,
    locationFilter,
    setLocationFilter,
    employmentTypeFilter,
    setEmploymentTypeFilter,
    activeFilter,
    setActiveFilter,
    sortBy,
    setSortBy,
    roleFamilyId: selectedRoleFamilyId,
    recommendationSourceSlug,
    resetFilters,
    isFiltered,
    filteredListings: displayedListings,
    totalCount: isCurrentQueryLoaded ? totalCount : 0,
    isLoading: isLoading || !isCurrentQueryLoaded,
    hasLoadError: isCurrentQueryLoaded && hasLoadError,
    loadMore,
    retryInitialLoad,
    isLoadingMore: isCurrentQueryLoaded && loadingMoreQueryKey === queryKey,
    hasMore: isCurrentQueryLoaded && hasMore,
    loadMoreError: isCurrentQueryLoaded && loadMoreError,
  };

  return (
    <JobDiscoveryContext.Provider value={value}>
      {children}
    </JobDiscoveryContext.Provider>
  );
}

/**
 * Interactive Job Feed component rendered in the #jobs section.
 */
export function JobFeed({ heading = "Recently Reviewed Opportunities" }: { heading?: string }) {
  const pathname = usePathname();
  const {
    filteredListings,
    totalCount,
    isFiltered,
    resetFilters,
    searchQuery,
    locationFilter,
    employmentTypeFilter,
    activeFilter,
    sortBy,
    roleFamilyId,
    recommendationSourceSlug,
    setSortBy,
    isLoading,
    hasLoadError,
    loadMore,
    retryInitialLoad,
    isLoadingMore,
    hasMore,
    loadMoreError,
  } = useJobDiscovery();

  return (
    <div>
      {/* Section Header & Sort Controls */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-forest pb-4 lg:mb-6">        <div>
        <p className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-sage uppercase">
          <svg
            className="h-3.5 w-3.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Verified Postings • Pan-India Recruitment</span>
        </p>
        <div className="flex items-baseline gap-2.5">
          <h2
            id="jobs-heading"
            className="font-serif text-lg font-medium tracking-tight text-charcoal md:text-2xl lg:text-3xl"
          >
            {heading}
          </h2>
          <span className="text-xs font-medium text-charcoal-muted" aria-live="polite">
            ({filteredListings.length} of {totalCount})
          </span>
        </div>
      </div>

        {/* Controls: Desktop Sort Dropdown + Refine / Reset Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Active Filters Clear Button */}
          {isFiltered ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-sand bg-sand-light px-2.5 py-1.5 text-xs font-semibold text-terracotta hover:bg-white hover:border-terracotta transition-colors shadow-subtle"
            >
              <svg
                className="h-3 w-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>Reset Filters</span>
            </button>
          ) : null}

          {/* Desktop Sort Selector */}
          <div className="flex min-h-10 w-[52%] max-w-[11rem] min-w-0 flex-none items-center gap-1.5 rounded-lg border border-sand bg-white px-2 py-0.5 text-xs text-charcoal shadow-subtle sm:min-h-11 sm:w-auto sm:max-w-none sm:px-3 sm:py-1.5">
            <svg
              className="hidden h-3.5 w-3.5 shrink-0 text-charcoal-muted sm:block"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M3 8h12M3 12h8" />
            </svg>
            <CustomSelect
              label="Sort:"
              value={sortBy}
              onChange={setSortBy}
              options={[
                ...(recommendationSourceSlug ? [{ value: "relevance", label: "Most Relevant" }] : []),
                { value: "newest", label: "Newest First" },
                { value: "deadline", label: "Deadline (Ascending)" },
                { value: "ctc", label: "CTC (High to Low)" },
              ]}
              className="min-w-0 flex-1 sm:flex-none"
              labelClassName="sr-only sm:not-sr-only sm:text-charcoal-muted sm:font-medium"
              buttonClassName="!h-9 w-full min-w-0 shrink border-0 bg-transparent px-0 py-0 text-xs font-medium shadow-none hover:border-transparent hover:bg-transparent focus-visible:ring-offset-0 sm:!h-11 sm:w-auto sm:shrink-0"
            />
          </div>

          {/* Filter & Sort Button (Mobile) */}
          <a
            href="#search"
            className="inline-flex min-h-11 sm:hidden items-center gap-1.5 rounded-lg border border-sand bg-white px-3 py-1.5 text-xs font-medium text-charcoal shadow-subtle hover:bg-sand-light active:bg-sand transition-colors"
          >
            <svg
              className="h-3.5 w-3.5 text-forest"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Filter &amp; Sort</span>
          </a>
        </div>
      </div>

      {/* Active Filter Tags Bar (if any filter is engaged) */}
      {isFiltered ? (
        <div className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-charcoal-muted">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted mr-1">
            Active Filters:
          </span>
          {searchQuery ? (
            <span className="inline-flex items-center gap-1 rounded bg-sand-light border border-sand px-2 py-0.5 text-[11px] text-charcoal">
              Query: &quot;{searchQuery}&quot;
            </span>
          ) : null}
          {locationFilter !== "all" ? (
            <span className="inline-flex items-center gap-1 rounded bg-sand-light border border-sand px-2 py-0.5 text-[11px] text-charcoal capitalize">
              Location: {locationFilter}
            </span>
          ) : null}
          {pathname === "/" && roleFamilyId ? (
            <span className="inline-flex items-center gap-1 rounded bg-sand-light border border-sand px-2 py-0.5 text-[11px] text-charcoal">
              Role family: {getRoleFamily(roleFamilyId)?.heading.replace(/ Jobs$/, "") ?? "Selected"}
            </span>
          ) : null}
          {employmentTypeFilter !== "all" ? (
            <span className="inline-flex items-center gap-1 rounded bg-sand-light border border-sand px-2 py-0.5 text-[11px] text-charcoal">
              Employment: {employmentTypeFilter}
            </span>
          ) : null}
          {activeFilter !== "All Roles" ? (
            <span className="inline-flex items-center gap-1 rounded bg-sand-light border border-sand px-2 py-0.5 text-[11px] text-charcoal">
              Category: {activeFilter}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Grid of Results or Empty State */}
      {isLoading ? (
        <div role="status" aria-live="polite" className="rounded-xl border border-sand bg-white p-8 text-center text-sm text-charcoal-muted">
          Loading current opportunities…
        </div>
      ) : hasLoadError ? (
        <div role="alert" className="rounded-xl border border-sand bg-white p-8 text-center shadow-subtle">
          <h3 className="font-serif text-lg font-medium text-charcoal mb-1">Opportunities are temporarily unavailable</h3>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-charcoal-muted leading-relaxed">
            We couldn&apos;t load current listings. Please try again later.
          </p>
          <button
            type="button"
            onClick={retryInitialLoad}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-5 py-2.5 text-xs font-semibold text-white shadow-subtle hover:bg-forest-light transition-colors"
          >
            Try again
          </button>
        </div>
      ) : filteredListings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 items-stretch">
          {filteredListings.map((listing) => (
            <JobCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-dashed border-sand bg-white p-8 sm:p-12 text-center shadow-subtle"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-sand-light text-charcoal-muted">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <h3 className="font-serif text-lg font-medium text-charcoal mb-1">
            No matching opportunities found
          </h3>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-charcoal-muted leading-relaxed mb-5">
            We couldn&apos;t find any current listings matching your search or selected filters. Try broadening your keywords or resetting filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center rounded-md bg-forest px-5 py-2.5 text-xs font-semibold text-white shadow-subtle hover:bg-forest-light transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      )}


      {!isLoading && !hasLoadError && filteredListings.length > 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          {loadMoreError ? (
            <div role="alert" className="flex flex-col items-center gap-2 text-sm text-charcoal-muted sm:flex-row">
              <span>More listings could not be loaded. Your current results are still available.</span>
              <button
                type="button"
                onClick={loadMore}
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-sand bg-white px-4 py-2 text-xs font-semibold text-forest hover:bg-sand-light transition-colors"
              >
                Retry
              </button>
            </div>
          ) : hasMore ? (
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-sand bg-white px-5 py-2.5 text-xs font-semibold text-forest shadow-subtle hover:bg-sand-light transition-colors disabled:cursor-wait disabled:opacity-70"
            >
              {isLoadingMore ? "Loading more opportunities…" : `Load ${PUBLIC_JOBS_PAGE_SIZE} more opportunities`}
            </button>
          ) : (
            <p role="status" className="text-xs text-charcoal-muted">
              You&apos;re viewing all {totalCount} matching opportunities.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
