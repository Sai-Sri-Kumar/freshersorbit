"use client";

import Link from "next/link";

export default function JobLoadError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full max-w-md rounded-xl border border-sand bg-white p-6 text-center shadow-card sm:p-8">
        <h1 className="mb-2 font-serif text-2xl font-medium tracking-tight text-charcoal">
          Opportunity temporarily unavailable
        </h1>
        <p className="mb-6 text-sm leading-relaxed text-charcoal-muted">
          We couldn&apos;t load this listing. Please try again in a moment.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center rounded-md bg-forest px-6 text-xs font-semibold text-white shadow-subtle hover:bg-forest-light"
          >
            Try again
          </button>
          <Link
            href="/#jobs"
            className="inline-flex h-11 items-center justify-center rounded-md border border-sand bg-white px-6 text-xs font-semibold text-charcoal hover:bg-sand-light"
          >
            Browse opportunities
          </Link>
        </div>
      </div>
    </main>
  );
}
