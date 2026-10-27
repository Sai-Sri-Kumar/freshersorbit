export function CommunityNotice() {
  return (
    <section className="px-4 py-4 sm:px-6 lg:px-8" aria-labelledby="alerts-heading">
      <div className="mx-auto max-w-[1200px]">
        <div className="rounded-lg border border-forest-dark bg-forest p-4 text-white shadow-card md:flex md:items-center md:justify-between md:gap-6">
          <div className="mb-3 flex items-start gap-3 md:mb-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-forest bg-forest-light text-sage-soft"
              aria-hidden="true"
            >
              <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                <path d="M12.031 2c-5.514 0-9.998 4.485-9.998 10 0 1.761.459 3.475 1.332 4.994l-1.365 4.986 5.12-1.343c1.472.802 3.129 1.224 4.811 1.224 5.514 0 10-4.485 10-10 0-5.515-4.486-10-10-10zm0 18.257c-1.503 0-2.977-.404-4.264-1.168l-.305-.181-3.17.831.846-3.088-.198-.316c-.84-1.336-1.284-2.887-1.284-4.485 0-4.551 3.703-8.257 8.258-8.257 4.553 0 8.258 3.706 8.258 8.257 0 4.551-3.705 8.257-8.257 8.257z" />
              </svg>
            </div>
            <div>
              <h2
                id="alerts-heading"
                className="text-sm leading-tight font-semibold text-white"
              >
                WhatsApp job updates
              </h2>
              <p className="mt-1 text-[11px] leading-snug text-sand-light/80">
                A WhatsApp channel is not configured. This block is reserved for
                a future digest of reviewed employer portal links.
              </p>
            </div>
          </div>
          <p className="rounded-md border border-forest-light bg-forest-dark px-4 py-2.5 text-center text-xs font-medium text-sand-light md:shrink-0">
            Join action unavailable
          </p>
        </div>
      </div>
    </section>
  );
}
