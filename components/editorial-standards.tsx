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
    title: "2. Eligibility Details When Available",
    shortTitle: "Eligibility Details When Available",
    body: "Eligibility details, such as passing-out year, cutoffs, and backlog allowances, are shown when disclosed by the employer.",
    pillarTag: "Employer Disclosures",
    icon: "check" as const,
  },
  {
    step: "3",
    title: "3. Publication & Expiry Checks",
    shortTitle: "Publication & Expiry Checks",
    body: "Public listings must be published and verified. Recorded application deadlines and listing expiries are checked when determining visibility.",
    pillarTag: "Public Eligibility",
    icon: "clock" as const,
  },
] as const;

export function EditorialStandards() {
  return (
    <section
      id="editorial-standards"
      className="bg-[#DCE6DA] px-4 py-10 sm:px-6 lg:px-8 lg:py-16"
      aria-labelledby="standards-heading"
      data-purpose="editorial-standards"
    >
      <div className="mx-auto max-w-[1375px]">
        {/* Section header */}
        <div className="mb-8 max-w-2xl lg:mb-10">
          <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-terracotta">
            Integrity Standard
          </p>
          <h2
            id="standards-heading"
            className="font-serif text-2xl font-semibold tracking-tight text-forest lg:text-3xl"
          >
            Editorial Verification Standards
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
            Public listings are filtered by publication and verification status, and by recorded application
            deadlines and listing expiries.
          </p>
        </div>

        {/* 3-column card grid */}
        <div className="grid gap-4 sm:gap-5 md:grid-cols-3 lg:gap-6">
          {STANDARDS.map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between rounded-xl border border-[#C7D5C5] bg-ivory p-5 sm:p-6 transition-colors hover:border-terracotta"
            >
              <div className="space-y-3">
                {/* Step number + icon */}
                {/* Step number + Title */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F2EFE8] text-forest font-semibold text-base">
                    {item.step}
                  </div>

                  <h3 className="text-sm font-semibold leading-snug text-forest sm:text-base">
                    {item.shortTitle}
                  </h3>
                </div>

                {/* Body */}
                <p className="text-xs leading-relaxed text-charcoal/80 sm:text-sm">
                  {item.body}
                </p>
              </div>

              {/* Pillar tag */}
              <div className="mt-5 flex items-center gap-2 border-t border-[#E9E4D9] pt-4 text-[11px] font-semibold uppercase tracking-wider text-forest">
                <span className="h-1.5 w-1.5 rounded-full bg-terracotta" aria-hidden="true" />
                {item.pillarTag}
              </div>
            </div>
          ))}
        </div>

        {/* Legal / Notice callout */}
        <div className="mt-6 flex flex-col gap-2 rounded-xl border border-[#D8D0C2] bg-[#E9E4D9] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-charcoal/80">
            <strong className="font-semibold text-forest">Notice:</strong>{" "}
            Independent editorial directory. Not affiliated with or endorsed by employers.
          </p>
          <a
            href="#editorial-standards"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-terracotta hover:text-[#8F4D32] transition-colors"
          >
            <span>Read Verification Methodology</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
