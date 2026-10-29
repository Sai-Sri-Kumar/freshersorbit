import { CategoryGrid } from "@/components/category-grid";
import { CommunityNotice } from "@/components/community-notice";
import { EditorialStandards } from "@/components/editorial-standards";
import { FilterChips } from "@/components/filter-chips";
import { JobDiscoveryProvider, JobFeed } from "@/components/job-discovery";
import { ResourceGuides } from "@/components/resource-guides";
import { SearchForm } from "@/components/search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";


export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-forest"
      >
        Skip to main content
      </a>

      {/* Top Editorial / Reference Bar */}
      <aside
        aria-label="Reference Period Banner"
        className="border-b border-forest/30 bg-forest-deep px-4 py-1.5 text-[11px] font-normal text-sand-light sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sage-soft"
              aria-hidden="true"
            />
            <span className="font-medium tracking-tight text-white">
              Reference Period: October 2026
            </span>
            <span className="hidden sm:inline text-sand-light/60">
              • Curated Independent Directory
            </span>
          </div>
          <span className="shrink-0 font-mono text-[10px] text-sand-light/75">
            Directory v2.6
          </span>
        </div>
      </aside>

      {/* Main Site Header */}
      <SiteHeader />

      <main id="main-content" className="flex-grow">
        {/* Interactive Job Discovery Scope (Hero Search + Filter Chips + Opportunities Feed) */}
        <JobDiscoveryProvider>
          {/* HERO SECTION */}
          <section
            className="border-b border-sand bg-ivory px-4 pt-6 pb-6 sm:px-6 sm:pt-8 sm:pb-8 lg:px-8 lg:pt-12 lg:pb-10"
            aria-labelledby="hero-heading"
            data-purpose="hero-section"
          >
            <div className="mx-auto max-w-[1200px]">
              {/* Curated Editorial Badge */}
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-sage/20 bg-sage-soft px-2.5 py-1 text-[11px] font-medium text-forest">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-forest"
                  aria-hidden="true"
                />
                <span>Curated IT Jobs &amp; Internships for Freshers</span>
              </div>

              {/* Hero Heading */}
              <h1
                id="hero-heading"
                className="mb-3 font-serif text-[28px] leading-[1.2] font-medium tracking-tight text-charcoal sm:text-4xl lg:text-[52px] lg:leading-[1.15]"
              >
                Find Your Next{" "}
                <span className="text-forest italic">Verified Opportunity.</span>
              </h1>

              {/* Subhead Description */}
              <p className="mb-5 max-w-3xl text-[13px] sm:text-base lg:text-lg leading-relaxed text-charcoal-muted">
                Independent discovery platform linking Indian engineering &amp; degree freshers directly to
                official employer application portals.
              </p>

              {/* Responsive Search Box */}
              <div className="mb-4 max-w-4xl">
                <SearchForm />
              </div>

              {/* Quick Filter Chips Row */}
              <div className="pt-1">
                <FilterChips />
              </div>
            </div>
          </section>

          {/* Minimal Reference Barometer Indicator (Mobile Anchor) */}
          <section className="flex items-center justify-between border-b border-sand bg-sand-light/60 px-4 py-2 text-[11px] text-charcoal-muted sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3">
              <p className="flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-forest"
                  aria-hidden="true"
                />
                <span className="font-medium text-charcoal">
                  Reference Date: 26 Oct 2026
                </span>
              </p>
              <span className="text-charcoal-muted font-normal">
                Independent Editorial Directory
              </span>
            </div>
          </section>

          {/* RECENTLY REVIEWED OPPORTUNITIES FEED */}
          <section
            id="jobs"
            className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
            aria-labelledby="jobs-heading"
            data-purpose="job-feed-section"
          >
            <div className="mx-auto max-w-[1200px]">
              <JobFeed />

              {/* View All Jobs Secondary Trigger */}
              <div className="mt-8 flex flex-col items-center justify-center text-center">
                <a
                  href="#jobs"
                  className="w-full sm:w-auto px-8 h-11 bg-white hover:bg-sand-light text-charcoal border border-sand text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 shadow-subtle transition-colors"
                >
                  <span>View All Jobs</span>
                  <svg
                    className="h-4 w-4 text-charcoal-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
                <p className="mt-2 text-[10px] text-charcoal-muted">
                  Sample listings shown for interface demonstration. Dates set to October 2026 reference period.
                </p>
              </div>
            </div>
          </section>
        </JobDiscoveryProvider>

        {/* POPULAR CATEGORIES */}
        <CategoryGrid />

        {/* EDITORIAL VERIFICATION STANDARDS */}
        <EditorialStandards />

        {/* WHATSAPP RECRUITMENT DIGEST */}
        <CommunityNotice />

        {/* CAREER & PLACEMENT GUIDES */}
        <ResourceGuides />
      </main>

      {/* COMPREHENSIVE BROADSHEET FOOTER */}
      <SiteFooter />
    </div>
  );
}
