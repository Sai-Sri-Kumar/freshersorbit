"use client";

import React, { FormEvent, useEffect, useState } from "react";
import { Search } from "lucide-react";
import {
  VERIFICATION_QUEUE_CATEGORIES,
  type VerificationQueueCategory,
} from "@/lib/verification-queue";

export const FILTER_OPTIONS = VERIFICATION_QUEUE_CATEGORIES;

interface Props {
  selected: VerificationQueueCategory;
  setSelected: (opt: VerificationQueueCategory, currentQuery: string) => void;
  query: string;
  setQuery: (q: string) => void;
  resetFilters: () => void;
}

export const VerificationQueueFilterBar: React.FC<Props> = ({ selected, setSelected, query, setQuery, resetFilters }) => {
  const [inputValue, setInputValue] = useState(query);

  useEffect(() => {
    if (inputValue.trim() === query.trim()) return;
    const timeout = window.setTimeout(() => setQuery(inputValue), 300);
    return () => window.clearTimeout(timeout);
  }, [inputValue, query, setQuery]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(inputValue);
  };

  const clearSearch = () => {
    setInputValue("");
    setQuery("");
  };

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
              key={opt.value}
              type="button"
              onClick={() => setSelected(opt.value, inputValue)}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${selected === opt.value ? "bg-forest text-white" : "bg-ivory text-charcoal border border-charcoal-muted"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Search + Clear */}
        <form onSubmit={submitSearch} className="flex items-center gap-2 w-full sm:w-auto" role="search">
          <div className="relative w-full sm:w-[300px]">
            <Search className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="text"
              placeholder="Search by job title or company..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="pl-10 pr-3 py-1 border border-charcoal-muted rounded-md text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-forest"
            />
            {inputValue && (
              <button
                type="button"
                onClick={clearSearch}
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
        </form>
      </div>
    </section>
  );
};

export default VerificationQueueFilterBar;
