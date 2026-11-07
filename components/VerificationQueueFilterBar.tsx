"use client";

import React from "react";
import { Search } from "lucide-react";

export const FILTER_OPTIONS = [
  "All Jobs",
  "Needs Verification",
  "Needs Recheck",
  "Deadline Approaching",
  "Expired Jobs",
] as const;

type FilterOption = typeof FILTER_OPTIONS[number];

interface Props {
  selected: FilterOption;
  setSelected: (opt: FilterOption) => void;
  query: string;
  setQuery: (q: string) => void;
  resetFilters: () => void;
}

export const VerificationQueueFilterBar: React.FC<Props> = ({ selected, setSelected, query, setQuery, resetFilters }) => {
  return (
    <section className="mt-8 space-y-4">
      {/* Heading */}
      <div>
        <h2 className="font-serif text-xl sm:text-2xl font-medium text-forest">
          Verification Queue
        </h2>
        <p className="text-sm text-charcoal-muted mt-1 max-w-2xl">
          Review and manage listings requiring attention.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(opt)}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${selected === opt ? "bg-forest text-white" : "bg-ivory text-charcoal border border-charcoal-muted"}`}
            >
              {opt}
            </button>
          ))}
        </div>

        {/* Search + Clear */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-[300px]">
            <Search className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="text"
              placeholder="Search by job title or company..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 pr-3 py-1 border border-charcoal-muted rounded-md text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-forest"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-muted hover:text-charcoal"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm text-charcoal-muted hover:text-charcoal"
          >
            Clear Filters
          </button>
        </div>
      </div>
    </section>
  );
};

export default VerificationQueueFilterBar;
