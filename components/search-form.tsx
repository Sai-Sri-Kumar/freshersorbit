"use client";

import { FormEvent, useId } from "react";
import { useJobDiscovery } from "@/components/job-discovery";
import { CustomSelect } from "@/components/ui/custom-select";

const LOCATION_OPTIONS = [
  { value: "all", label: "All Locations / Pan-India" },
  { value: "bengaluru", label: "Bengaluru, KA" },
  { value: "hyderabad", label: "Hyderabad, TG" },
  { value: "pune", label: "Pune, MH" },
  { value: "chennai", label: "Chennai, TN" },
  { value: "vijayawada", label: "Vijayawada, AP" },
  { value: "remote", label: "Remote / Flexible" },
] as const;

const EMPLOYMENT_TYPE_OPTIONS = [
  { value: "all", label: "All Employment Types" },
  { value: "Full-Time", label: "Full-time" },
  { value: "Part-Time", label: "Part-time" },
  { value: "Internship", label: "Internship" },
  { value: "Contract", label: "Contract" },
  { value: "Graduate Trainee", label: "Graduate Trainee" },
] as const;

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
    const jobsSection = document.getElementById("jobs");
    if (jobsSection) jobsSection.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <form
      id="search"
      onSubmit={handleSubmit}
      className="grid w-full grid-cols-1 items-end gap-2 rounded-lg border-0 bg-ivory p-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(190px,1fr)_minmax(190px,1fr)_auto] lg:gap-2.5 lg:p-2.5"
      aria-describedby={helpId}
      role="search"
    >
      <p id={helpId} className="sr-only">
        Search by job title, role, company or skills, and filter by location or employment type.
      </p>

      <div className="relative min-w-0 self-end">
        <label htmlFor="job-search" className="sr-only">
          Job title, role, company or skill
        </label>
        <input
          id="job-search"
          name="q"
          type="search"
          autoComplete="off"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Job title, role, company or skill"
          className="h-11 w-full rounded-md border border-sand bg-white px-3 text-xs text-charcoal placeholder:text-charcoal-muted/80 transition-colors focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest sm:text-sm"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-charcoal-muted hover:text-charcoal"
            aria-label="Clear search input"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </button>
        ) : null}
      </div>

      <div className="min-w-0">
        <label className="mb-1 block text-[10px] font-medium text-charcoal-muted">
          Filter by location
        </label>
        <CustomSelect
          label="Filter by location"
          value={locationFilter}
          onChange={setLocationFilter}
          options={LOCATION_OPTIONS}
          className="min-w-0 w-full"
          buttonClassName="h-11 w-full rounded-md border border-sand bg-white px-3 text-xs hover:bg-white"
        />
      </div>

      <div className="min-w-0">
        <label className="mb-1 block text-[10px] font-medium text-charcoal-muted">
          Filter by employment type
        </label>
        <CustomSelect
          label="Filter by employment type"
          value={employmentTypeFilter}
          onChange={(value) => setEmploymentTypeFilter(value as typeof employmentTypeFilter)}
          options={EMPLOYMENT_TYPE_OPTIONS}
          className="min-w-0 w-full"
          buttonClassName="h-11 w-full rounded-md border border-sand bg-white px-3 text-xs hover:bg-white"
        />
      </div>

      <button
        type="submit"
        className="flex h-11 w-full shrink-0 items-center justify-center rounded-md bg-[#713f25] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#5f351f] active:bg-[#4f2c1a] sm:col-span-2 lg:col-span-1"
      >
        Search Jobs
      </button>
    </form>
  );
}
