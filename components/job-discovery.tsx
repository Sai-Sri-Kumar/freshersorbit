"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { PublicListing } from "@/lib/public-listings";
import { JobCard } from "@/components/job-card";

type JobDiscoveryContextType = {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  locationFilter: string;
  setLocationFilter: (location: string) => void;
  activeFilter: string;
  setActiveFilter: (filter: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  resetFilters: () => void;
  isFiltered: boolean;
  filteredListings: PublicListing[];
  totalCount: number;
  isLoading: boolean;
  hasLoadError: boolean;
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
}: {
  children: React.ReactNode;
}) {
  // State for job listings (real or fallback)
  const [listings, setListings] = useState<PublicListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  // Fetch jobs from Supabase on client mount
  useEffect(() => {
    async function load() {
      try {
        const { fetchJobs } = await import('@/lib/supabase/client');
        const data = await fetchJobs();
        setListings(data);
      } catch (e) {
        console.error('Error loading jobs:', e);
        setHasLoadError(true);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("All Roles");
  const [sortBy, setSortBy] = useState("newest");

  const isFiltered = useMemo(() => {
    return (
      searchQuery.trim().length > 0 ||
      locationFilter !== "all" ||
      activeFilter !== "All Roles"
    );
  }, [searchQuery, locationFilter, activeFilter]);

  const resetFilters = () => {
    setSearchQuery("");
    setLocationFilter("all");
    setActiveFilter("All Roles");
    setSortBy("newest");
  };

  const filteredListings = useMemo(() => {
    return listings
      .filter((listing) => {
        // 1. Text Search Filter
        if (searchQuery.trim().length > 0) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = listing.title.toLowerCase().includes(q);
          const matchCompany = listing.company.toLowerCase().includes(q);
          const matchTags = listing.tags.some((t) => t.toLowerCase().includes(q));
          const matchSkills = listing.skills.some((s) => s.toLowerCase().includes(q));
          const matchEligibility = listing.eligibility.toLowerCase().includes(q);
          const matchLocation = listing.location.toLowerCase().includes(q);
          if (!matchTitle && !matchCompany && !matchTags && !matchSkills && !matchEligibility && !matchLocation) {
            return false;
          }
        }
        // 2. Location Filter
        if (locationFilter !== "all") {
          if (locationFilter === "remote") {
            const isRemote = listing.city === "remote" || listing.location.toLowerCase().includes("remote");
            if (!isRemote) return false;
          } else {
            const matchesCity = listing.city === locationFilter || listing.location.toLowerCase().includes(locationFilter);
            if (!matchesCity) return false;
          }
        }
        // 3. Category / Batch Filter Chips
        if (activeFilter !== "All Roles") {
          switch (activeFilter) {
            case "IT & Software":
              if (listing.category !== "it-software") return false;
              break;
            case "Graduate Internships":
              if (listing.category !== "internships" && listing.employmentType !== "Internship") return false;
              break;
            case "Remote Entry":
              if (listing.city !== "remote" && !listing.location.toLowerCase().includes("remote")) return false;
              break;
            default:
              break;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "deadline") {
          const da = a.deadline ?? "";
          const db = b.deadline ?? "";
          return da.localeCompare(db);
        }
        if (sortBy === "ctc") {
          const parse = (val: string) => Number(val.replace(/,/g, "").match(/[0-9]+(?:\.[0-9]+)?/)?.[0] ?? 0);
          return parse(b.compensationValue) - parse(a.compensationValue);
        }
        return 0;
      });
  }, [listings, searchQuery, locationFilter, activeFilter, sortBy]);

  const value = {
    searchQuery,
    setSearchQuery,
    locationFilter,
    setLocationFilter,
    activeFilter,
    setActiveFilter,
    sortBy,
    setSortBy,
    resetFilters,
    isFiltered,
    filteredListings,
    totalCount: listings.length,
    isLoading,
    hasLoadError,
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
export function JobFeed() {
  const {
    filteredListings,
    totalCount,
    isFiltered,
    resetFilters,
    searchQuery,
    locationFilter,
    activeFilter,
    sortBy,
    setSortBy,
    isLoading,
    hasLoadError,
  } = useJobDiscovery();

  return (
    <div>
      {/* Section Header & Sort Controls */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 lg:mb-6">
        <div>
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
              Recently Reviewed Opportunities
            </h2>
            <span className="text-xs font-medium text-charcoal-muted">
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
          <div className="hidden sm:flex min-h-11 items-center gap-1.5 rounded-lg border border-sand bg-white px-3 py-1.5 text-xs text-charcoal shadow-subtle">
            <svg
              className="h-3.5 w-3.5 text-charcoal-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M3 8h12M3 12h8" />
            </svg>
            <label htmlFor="sort-select" className="text-charcoal-muted font-medium">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent font-medium text-charcoal cursor-pointer focus:outline-none text-xs"
            >
              <option value="newest">Newest First</option>
              <option value="deadline">Deadline (Ascending)</option>
              <option value="ctc">CTC (High to Low)</option>
            </select>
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
    </div>
  );
}
