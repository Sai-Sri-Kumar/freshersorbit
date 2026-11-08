import Link from "next/link";
import type { PublicListing } from "@/lib/public-listings";
import { formatKolkataDate } from "@/lib/helpers/date";

export function JobCard({ listing }: { listing: PublicListing }) {
  const jobUrl = `/jobs/${listing.slug}`;

  return (
    <article
      className="flex flex-col justify-between rounded-xl border border-sand bg-white p-4 sm:p-5 shadow-card transition-all hover:border-charcoal hover:shadow-paper"
      data-purpose="job-card"
    >
      <div className="space-y-3">
        {/* Card Header: Monogram, Company, Location, and Status Badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sand bg-sand-light text-sm font-bold text-forest shadow-subtle"
              aria-hidden="true"
            >
              {listing.initial}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h3 className="truncate text-xs sm:text-sm font-semibold text-charcoal leading-tight">
                  {listing.company}
                </h3>
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-sage"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  aria-label="Verified company"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-charcoal-muted truncate">
                <svg
                  className="h-3 w-3 shrink-0 text-charcoal-muted/70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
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
                <span className="truncate">{listing.location}</span>
              </p>
            </div>
          </div>

          {listing.highlighted ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-terracotta/20 bg-terracotta-soft px-2.5 py-0.5 text-[10px] font-semibold text-terracotta-dark shadow-subtle">
              <span className="h-1.5 w-1.5 rounded-full bg-terracotta animate-pulse" />
              Closing Soon
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded border border-sand bg-sand-light px-2 py-0.5 text-[10px] font-medium text-charcoal-muted">
              {listing.badge || "Verified Posting"}
            </span>
          )}
        </div>

        {/* Editorial Desk Review Tag */}
        <div className="flex items-center gap-1.5 rounded border border-sage/20 bg-sage-light/70 px-2.5 py-1 text-[10px] font-medium text-sage">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
          <span className="truncate">
            Last reviewed by editorial desk: {listing.reviewDate || "Date not available"}
          </span>
        </div>

        {/* Role Title with Link */}
        <h4 className="text-sm font-semibold text-charcoal leading-snug line-clamp-2 min-h-[2.5rem]">
          <Link
            href={jobUrl}
            className="hover:text-forest transition-colors"
          >
            {listing.title}
          </Link>
        </h4>

        {/* 2-Column Key-Value Metadata Grid */}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-md border border-sand bg-sand-light/60 p-3 text-xs">
          <div>
            <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              Eligibility
            </dt>
            <dd className="text-[11px] font-semibold text-charcoal truncate">
              {listing.eligibility}
            </dd>
          </div>
          <div>
            <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              {listing.compensationLabel}
            </dt>
            <dd className="text-[11px] font-bold text-forest tabular-nums truncate">
              {listing.compensationValue}
            </dd>
          </div>
          <div>
            <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              Deadline
            </dt>
            <dd className="text-[11px] font-semibold text-charcoal truncate">
              {listing.deadline ? formatKolkataDate(listing.deadline) : "Not disclosed"}
            </dd>
          </div>
          <div>
            <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              Employment Type
            </dt>
            <dd className="text-[11px] font-semibold text-charcoal truncate">
              {listing.employmentType}
            </dd>
          </div>
          <div>
            <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              Source
            </dt>
            <dd className="text-[11px] text-charcoal-muted truncate">
              {listing.source || "Not disclosed"}
            </dd>
          </div>
        </dl>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5">
          {listing.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-sand-light px-2 py-0.5 text-[10px] font-medium text-charcoal-muted"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Card Action Link to Detail Page */}
      <div className="mt-3.5 pt-3.5 border-t border-sand/60">
        <Link
          href={jobUrl}
          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-md bg-forest px-4 text-xs font-medium text-white shadow-subtle hover:bg-forest-light active:bg-forest-dark transition-colors"
        >
          <span>View Details &amp; Apply</span>
          <svg
            className="h-3.5 w-3.5 text-sage-soft"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>
    </article>
  );
}
