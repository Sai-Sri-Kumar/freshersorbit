import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function JobNotFound() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />

      <main className="flex-grow flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-md w-full rounded-xl border border-sand bg-white p-6 sm:p-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sand-light text-forest">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted block mb-1">
            404 Error
          </span>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-charcoal mb-2">
            Opportunity Not Found
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed mb-6">
            The requested opportunity listing does not exist in the FreshersOrbit directory or has been archived.
          </p>
          <Link
            href="/#jobs"
            className="inline-flex h-11 items-center justify-center rounded-md bg-forest px-6 text-xs font-semibold text-white shadow-subtle hover:bg-forest-light transition-colors"
          >
            ← Return to All Opportunities
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

