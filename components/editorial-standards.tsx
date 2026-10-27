const STANDARDS = [
  {
    title: "1. Primary source links only",
    body: "When live listings are published, they will point to official employer career portals rather than resume-collection middlemen.",
    icon: "link",
  },
  {
    title: "2. Explicit batch and backlog criteria",
    body: "Published cards will mark passing-out year, cut-offs and backlog rules so applicants can judge fit before spending time.",
    icon: "check",
  },
  {
    title: "3. Manual expiry auditing",
    body: "Expired drives will be archived when employer caps are reached or verified deadlines close. That workflow is not live on this preview.",
    icon: "clock",
  },
] as const;

function StandardIcon({ name }: { name: (typeof STANDARDS)[number]["icon"] }) {
  if (name === "link") {
    return (
      <path
        d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (name === "check") {
    return (
      <path
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <path
      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function EditorialStandards() {
  return (
    <section
      id="editorial-standards"
      className="px-4 py-6 sm:px-6 lg:px-8"
      aria-labelledby="standards-heading"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-4 max-w-2xl">
          <p className="text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
            Integrity standard
          </p>
          <h2
            id="standards-heading"
            className="mt-0.5 font-serif text-base font-medium tracking-tight text-charcoal md:text-xl"
          >
            Editorial verification standards
          </h2>
          <p className="mt-1 text-[11px] text-charcoal-muted md:text-sm">
            These are the rules FreshersOrbit intends to apply before publishing
            live vacancies. They describe process, not a claim that listings on
            this page have already been verified.
          </p>
        </div>
        <div className="grid gap-2.5 md:grid-cols-3">
          {STANDARDS.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-md border border-sand bg-white p-3.5 shadow-subtle"
            >
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded bg-sage-light text-sage">
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <StandardIcon name={item.icon} />
                </svg>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-[11px] leading-snug text-charcoal-muted">
                  {item.body}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-md border border-sand bg-sand-light/60 p-2.5 text-center">
          <p className="text-[10px] text-charcoal-muted">
            <strong className="font-semibold text-charcoal">Notice:</strong>{" "}
            Independent editorial directory. Not affiliated with or endorsed by
            employers.
          </p>
        </div>
      </div>
    </section>
  );
}
