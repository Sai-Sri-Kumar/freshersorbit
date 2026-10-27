export function CommunityNotice() {
  return (
    <section
      id="community"
      className="px-4 py-4 sm:px-6 lg:px-8 lg:py-6"
      aria-labelledby="community-heading"
      data-purpose="community-cta"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="rounded-xl border border-forest-dark bg-forest p-5 sm:p-6 lg:p-8 text-white shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-forest-light bg-forest-deep px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sage-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-sage-soft animate-pulse" />
              <span>Real-time Recruitment Broadcast</span>
            </div>
            <h2
              id="community-heading"
              className="font-serif text-lg sm:text-2xl lg:text-3xl font-medium tracking-tight text-white mb-2"
            >
              FreshersOrbit Job Updates on WhatsApp
            </h2>
            <p className="text-xs sm:text-sm text-sand-light/85 leading-relaxed">
              Periodic digests of verified employer portal links as new listings are reviewed and
              published by our editorial desk. No spam, no forward chains.
            </p>
          </div>

          <div className="w-full sm:w-auto shrink-0">
            <a
              href="#community"
              title="WhatsApp channel integration"
              className="flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-white px-6 text-xs font-semibold text-forest shadow-paper hover:bg-sand-light transition-all"
            >
              <svg
                className="h-4 w-4 fill-current text-forest"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12.031 2c-5.514 0-9.998 4.485-9.998 10 0 1.761.459 3.475 1.332 4.994l-1.365 4.986 5.12-1.343c1.472.802 3.129 1.224 4.811 1.224 5.514 0 10-4.485 10-10 0-5.515-4.486-10-10-10zm0 18.257c-1.503 0-2.977-.404-4.264-1.168l-.305-.181-3.17.831.846-3.088-.198-.316c-.84-1.336-1.284-2.887-1.284-4.485 0-4.551 3.703-8.257 8.258-8.257 4.553 0 8.258 3.706 8.258 8.257 0 4.551-3.705 8.257-8.257 8.257z" />
              </svg>
              <span>Join WhatsApp Channel</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
