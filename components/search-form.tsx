"use client";

import { FormEvent, useId } from "react";
import { useJobDiscovery } from "@/components/job-discovery";

export function SearchForm() {
  const helpId = useId();
  const {
    searchQuery,
    setSearchQuery,
    locationFilter,
    setLocationFilter,
    employmentTypeFilter,
    setEmploymentTypeFilter,
  } = useJobDiscovery();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Smoothly focus/scroll to jobs feed on submit
    const jobsSection = document.getElementById("jobs");
    if (jobsSection) {
      jobsSection.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <form
      id="search"
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 rounded-lg border border-sand bg-white p-2.5 shadow-card md:rounded-xl md:p-2 md:flex-row md:items-center md:gap-1"
      aria-describedby={helpId}
      role="search"
    >
      <p id={helpId} className="sr-only">
        Search by job title, role, company or skills, and filter by location or employment type.
      </p>

      {/* Primary Role/Skill Input */}
      <div className="relative flex flex-1 items-center min-w-0">
        <svg
          className="pointer-events-none absolute left-3 h-4 w-4 text-charcoal-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <label htmlFor="job-search" className="sr-only">
          Job title, role, company or skill
        </label>
        <input
          id="job-search"
          name="q"
          type="search"
          autoComplete="off"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Job title, role, company, or tech stack..."
          className="h-11 w-full rounded-md border border-sand bg-white py-2 pr-8 pl-9 text-xs text-charcoal placeholder:text-charcoal-muted/70 focus:outline-none focus:ring-1 focus:ring-forest focus:border-forest md:border-transparent md:bg-transparent md:text-sm transition-colors"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-2.5 text-charcoal-muted hover:text-charcoal p-1 cursor-pointer"
            aria-label="Clear search input"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        ) : null}
      </div>

      {/* Hairline Divider (Desktop) */}
      <div
        className="hidden md:block h-8 w-px bg-sand shrink-0 mx-1"
        aria-hidden="true"
      />

      {/* Location Selector (Desktop/Tablet) */}
      <div className="flex items-center gap-2 rounded-md bg-sand-light/50 px-3 py-1.5 md:bg-transparent md:px-2 md:py-0 md:w-64 shrink-0">
        <svg
          className="h-4 w-4 shrink-0 text-charcoal-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
        <label htmlFor="location-select" className="sr-only">
          Filter by location
        </label>
        <select
          id="location-select"
          name="location"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="h-11 w-full cursor-pointer bg-transparent text-xs text-charcoal focus:outline-none md:text-sm"
        >
          <option value="all">All Locations / Pan-India</option>
          <option value="bengaluru">Bengaluru, KA</option>
          <option value="hyderabad">Hyderabad, TG</option>
          <option value="pune">Pune, MH</option>
          <option value="chennai">Chennai, TN</option>
          <option value="remote">Remote / Flexible</option>
        </select>
      </div>

      {/* Employment Type Selector */}
      <div className="flex items-center gap-2 rounded-md bg-sand-light/50 px-3 py-1.5 md:bg-transparent md:px-2 md:py-0 md:w-56 shrink-0">
        <svg
          className="h-4 w-4 shrink-0 text-charcoal-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7H4m13 5H7m9 5H9" />
        </svg>
        <label htmlFor="employment-type-select" className="sr-only">
          Filter by employment type
        </label>
        <select
          id="employment-type-select"
          name="employment_type"
          value={employmentTypeFilter}
          onChange={(e) => setEmploymentTypeFilter(e.target.value as typeof employmentTypeFilter)}
          className="h-11 w-full cursor-pointer bg-transparent text-xs text-charcoal focus:outline-none md:text-sm"
        >
          <option value="all">All Employment Types</option>
          <option value="Full-Time">Full-time</option>
          <option value="Part-Time">Part-time</option>
          <option value="Internship">Internship</option>
          <option value="Contract">Contract</option>
          <option value="Graduate Trainee">Graduate Trainee</option>
        </select>
      </div>

      {/* Search Submit Button */}
      <button
        type="submit"
        className="flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-md bg-forest px-5 text-xs font-semibold tracking-wide text-white shadow-subtle hover:bg-forest-light active:bg-forest-dark md:h-11 md:w-auto transition-colors cursor-pointer"
      >
        <span>Search Jobs</span>
        <svg
          className="h-3.5 w-3.5 text-sage-soft"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M14 5l7 7m0 0l-7 7m7-7H3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </form>
  );
}
