"use client";

import { FormEvent, useId, useState } from "react";

export function SearchForm() {
  const helpId = useId();
  const statusId = useId();
  const [status, setStatus] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(
      "Search is not implemented yet. This control is a layout preview only.",
    );
  }

  return (
    <form
      id="search"
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 rounded-lg border border-sand bg-white p-2.5 shadow-card"
      aria-describedby={helpId}
    >
      <p id={helpId} className="text-[11px] leading-snug text-charcoal-muted">
        Search is not yet implemented. Submitting will not query listings.
      </p>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
        <div className="relative min-w-0 flex-1">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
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
            Job title, company or skill
          </label>
          <input
            id="job-search"
            name="q"
            type="search"
            autoComplete="off"
            placeholder="Job title, company or skill..."
            className="h-10 w-full rounded-md border border-sand bg-white py-2 pr-3 pl-9 text-xs text-charcoal placeholder:text-charcoal-muted/70"
          />
        </div>
        <button
          className="flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-md bg-forest px-4 text-xs font-medium tracking-wide text-white shadow-subtle hover:bg-forest-light active:bg-forest-dark sm:h-10 sm:w-auto"
          type="submit"
        >
          <span>Search jobs</span>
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
      </div>
      <p id={statusId} className="min-h-4 text-[11px] text-forest" role="status">
        {status}
      </p>
    </form>
  );
}
