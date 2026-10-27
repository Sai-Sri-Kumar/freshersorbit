const STANDARDS = [
  {
    step: "1",
    title: "1. Primary Source Direct Links Only",
    shortTitle: "Primary Source Direct Links Only",
    body: "Exclusively linking to official Workday, Greenhouse, Taleo, and corporate portal endpoints. No affiliate resume middlemen or ad-walled redirect walls.",
    pillarTag: "Zero Intermediaries",
    icon: "link" as const,
  },
  {
    step: "2",
    title: "2. Explicit Batch & Backlog Criteria",
    shortTitle: "Explicit Batch & Backlog Criteria",
    body: "Every card explicitly marks passing out year, cutoff percentages, and active backlogs allowance so you avoid wasting application hours on disqualified submissions.",
    pillarTag: "Precision Filters",
    icon: "check" as const,
  },
  {
    step: "3",
    title: "3. Manual Expiry Auditing",
    shortTitle: "Manual Expiry Auditing",
    body: "Expired drives are archived promptly when employer application caps are reached or verified deadlines close, preserving fresh results across all tags.",
    pillarTag: "Daily Reconciliation",
    icon: "clock" as const,
  },
] as const;

function StandardIcon({ name }: { name: (typeof STANDARDS)[number]["icon"] }) {
  if (name === "link") {
    return (
      <svg
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (name === "check") {
    return (
      <svg
        className="h-4 w-4"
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
    );
  }
  return (
    <svg
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditorialStandards() {
  return (
    <section
      id="editorial-standards"
      className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
      aria-labelledby="standards-heading"
      data-purpose="editorial-standards"
    >
      <div className="mx-auto max-w-[1200px]">
        {/* Section Header */}
        <div className="mb-4 max-w-2xl lg:mb-6">
          <span className="text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
            Integrity Standard
          </span>
          <h2
            id="standards-heading"
            className="mt-0.5 font-serif text-lg font-medium tracking-tight text-charcoal md:text-2xl lg:text-3xl"
          >
            Editorial Verification Standards
          </h2>
          <p className="mt-1 text-xs text-charcoal-muted md:text-sm leading-relaxed">
            We review employer portal links and eligibility details before publishing, aiming to reduce
            misleading listings.
          </p>
        </div>

        {/* 3-Column Grid on Desktop, Stack on Mobile */}
        <div className="grid gap-3 sm:gap-4 md:grid-cols-3 lg:gap-6">
          {STANDARDS.map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between rounded-xl border border-sand bg-white p-4 sm:p-5 shadow-subtle hover:border-forest/40 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sage-light text-sage font-bold text-sm shadow-subtle">
                    {item.step}
                  </div>
                  <h3 className="text-xs sm:text-sm font-semibold text-charcoal leading-snug">
                    {item.shortTitle}
                  </h3>
                </div>
                <p className="text-[11px] sm:text-xs text-charcoal-muted leading-relaxed">
                  {item.body}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-sand/60 flex items-center gap-1.5 text-[11px] font-semibold text-forest uppercase tracking-wider">
                <StandardIcon name={item.icon} />
                <span>{item.pillarTag}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Legal / Notice Callout */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-sand bg-sand-light/60 p-3 text-center sm:text-left text-xs text-charcoal-muted">
          <p className="text-[11px]">
            <strong className="font-semibold text-charcoal">Notice:</strong>{" "}
            Independent editorial directory. Not affiliated with or endorsed by employers.
          </p>
          <a
            href="#editorial-standards"
            className="text-[11px] font-semibold text-forest hover:underline inline-flex items-center justify-center gap-1 shrink-0"
          >
            <span>Read Verification Methodology</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
