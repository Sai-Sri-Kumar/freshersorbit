import { SAMPLE_GUIDES } from "@/lib/sample-listings";

export function ResourceGuides() {
  return (
    <section
      id="guides"
      className="border-t border-sand bg-white px-4 py-6 sm:px-6 lg:px-8"
      aria-labelledby="guides-heading"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-4 max-w-2xl">
          <p className="text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
            Placement intelligence
          </p>
          <h2
            id="guides-heading"
            className="font-serif text-base font-medium tracking-tight text-charcoal md:text-xl"
          >
            Career and prep guides
          </h2>
          <p className="mt-1 text-[11px] text-charcoal-muted md:text-sm">
            Topics we plan to cover. Full guides are not published on this
            preview, so there are no article links yet.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {SAMPLE_GUIDES.map((guide) => (
            <article
              key={guide.id}
              className="rounded-md border border-sand bg-ivory/40 p-3.5 shadow-subtle"
            >
              <p className="mb-1.5">
                <span className="rounded border border-sand bg-sand-light px-2 py-0.5 text-[10px] font-semibold tracking-wider text-forest uppercase">
                  {guide.kicker}
                </span>
              </p>
              <h3 className="text-xs leading-snug font-semibold text-charcoal md:text-sm">
                {guide.title}
              </h3>
              <p className="mt-1 line-clamp-3 text-[11px] text-charcoal-muted">
                {guide.summary}
              </p>
              <p className="mt-2 text-[11px] text-charcoal-muted">
                Guide not published yet
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
