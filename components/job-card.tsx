import type { SampleListing } from "@/lib/sample-listings";

export function JobCard({ listing }: { listing: SampleListing }) {
  return (
    <article className="relative overflow-hidden rounded-lg border border-sand bg-white p-4 shadow-card transition-colors hover:border-charcoal hover:shadow-paper sm:p-6">
      {listing.highlighted ? (
        <p className="absolute top-0 right-0 rounded-bl bg-terracotta px-2.5 py-0.5 text-[10px] font-semibold tracking-tight text-white shadow-subtle">
          Sample card
        </p>
      ) : null}

      <div
        className={`mb-2 flex items-start justify-between gap-2 ${listing.highlighted ? "pr-24" : ""}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-sand bg-sand-light text-sm font-bold text-forest"
            aria-hidden="true"
          >
            {listing.initial}
          </div>
          <div className="min-w-0">
            <h3 className="text-xs leading-tight font-semibold text-charcoal">
              {listing.company}
            </h3>
            <p className="mt-0.5 flex items-start gap-1 text-[11px] text-charcoal-muted">
              <svg
                className="mt-0.5 h-3 w-3 shrink-0 text-charcoal-muted/70"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{listing.location}</span>
            </p>
          </div>
        </div>
      </div>

      <p className="mb-2 inline-flex items-center gap-1 rounded border border-sand bg-sand-light px-2 py-0.5 text-[10px] font-medium text-charcoal-muted">
        Illustrative sample — not a live vacancy
      </p>

      <h4 className="mb-2.5 text-sm leading-snug font-semibold text-charcoal">
        {listing.title}
      </h4>

      <dl className="mb-3 grid grid-cols-1 gap-2.5 rounded-md border border-sand bg-sand-light/60 p-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
            Eligibility
          </dt>
          <dd className="text-[11px] font-semibold text-charcoal">
            {listing.eligibility}
          </dd>
        </div>
        <div>
          <dt className="mb-0.5 block text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
            {listing.compensationLabel}
          </dt>
          <dd className="font-sans text-xs font-medium text-charcoal tabular-nums">
            {listing.compensationValue}
          </dd>
        </div>
        <div className="border-t border-sand/60 pt-2 sm:col-span-2">
          <dt className="text-[11px] font-normal text-charcoal-muted">
            Application window
          </dt>
          <dd className="text-[11px] font-semibold text-charcoal">
            Not a live deadline
          </dd>
        </div>
      </dl>

      <ul className="mb-3.5 flex flex-wrap gap-1.5">
        {listing.tags.map((tag) => (
          <li
            key={tag}
            className="rounded bg-sand-light px-2 py-0.5 text-[10px] font-medium text-charcoal-muted"
          >
            {tag}
          </li>
        ))}
      </ul>

      <p className="rounded-md border border-dashed border-sand bg-ivory px-3 py-2 text-center text-[11px] text-charcoal-muted">
        No application action — this card is for interface demonstration only.
      </p>
    </article>
  );
}
