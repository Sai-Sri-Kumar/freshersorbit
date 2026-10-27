import { SAMPLE_GUIDES } from "@/lib/sample-listings";

export function ResourceGuides() {
  return (
    <section
      id="guides"
      className="border-t border-sand bg-white px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
      aria-labelledby="guides-heading"
      data-purpose="career-guides"
    >
      <div className="mx-auto max-w-[1200px]">
        {/* Section Header */}
        <div className="mb-4 flex items-end justify-between lg:mb-6">
          <div>
            <span className="text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              Placement Intelligence
            </span>
            <h2
              id="guides-heading"
              className="mt-0.5 font-serif text-lg font-medium tracking-tight text-charcoal md:text-2xl lg:text-3xl"
            >
              Career &amp; Placement Guides
            </h2>
          </div>
          <a
            href="#guides"
            className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-1"
          >
            <span>All Guides</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>

        {/* 3-Column Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4 lg:gap-6">
          {SAMPLE_GUIDES.map((guide) => (
            <article
              key={guide.id}
              className="group flex flex-col justify-between rounded-xl border border-sand bg-ivory/40 p-4 sm:p-5 shadow-subtle hover:bg-white hover:border-forest/40 hover:shadow-paper transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="rounded border border-sand bg-sand-light px-2 py-0.5 font-semibold tracking-wider text-forest uppercase">
                    {guide.kicker}
                  </span>
                  <span className="text-charcoal-muted font-medium">
                    {guide.readTime}
                  </span>
                </div>
                <h3 className="text-xs sm:text-sm font-semibold text-charcoal leading-snug group-hover:text-forest transition-colors">
                  {guide.title}
                </h3>
                <p className="line-clamp-3 text-[11px] sm:text-xs text-charcoal-muted leading-relaxed">
                  {guide.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-sand/60">
                <a
                  href="#guides"
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-forest group-hover:underline"
                >
                  <span>Read Complete Guide</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
