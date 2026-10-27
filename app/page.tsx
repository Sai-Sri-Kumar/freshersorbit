import { CategoryGrid } from "@/components/category-grid";
import { CommunityNotice } from "@/components/community-notice";
import { EditorialStandards } from "@/components/editorial-standards";
import { FilterChips } from "@/components/filter-chips";
import { JobCard } from "@/components/job-card";
import { ResourceGuides } from "@/components/resource-guides";
import { SearchForm } from "@/components/search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SAMPLE_LISTINGS } from "@/lib/sample-listings";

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
            {/* Section Header & Sort Controls */}
            <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 lg:mb-6">
              <div>
                <p className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-sage uppercase">
                  <svg
                    className="h-3.5 w-3.5 shrink-0"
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
                  <span>Verified Postings • Pan-India Recruitment</span>
                </p>
                <h2
                  id="jobs-heading"
                  className="font-serif text-lg font-medium tracking-tight text-charcoal md:text-2xl lg:text-3xl"
                >
                  Recently Reviewed Opportunities
                </h2>
              </div>

              {/* Controls: Desktop Sort Dropdown + Refine Button / Mobile Filter & Sort */}
              <div className="flex items-center gap-2">
                {/* Desktop Sort Selector */}
                <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-sand bg-white px-3 py-1.5 text-xs text-charcoal shadow-subtle">
                  <svg
                    className="h-3.5 w-3.5 text-charcoal-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 4h18M3 8h12M3 12h8"
                    />
                  </svg>
                  <label htmlFor="sort-select" className="text-charcoal-muted font-medium">
                    Sort:
                  </label>
                  <select
                    id="sort-select"
                    defaultValue="newest"
                    className="bg-transparent font-medium text-charcoal cursor-pointer focus:outline-none text-xs"
                  >
                    <option value="newest">Newest First</option>
                    <option value="deadline">Deadline (Ascending)</option>
                    <option value="ctc">CTC (High to Low)</option>
                  </select>
                </div>

                {/* Refine / Filter Button */}
                <button
                  type="button"
                  title="Filter & Sort"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sand bg-white px-3 py-1.5 text-xs font-medium text-charcoal shadow-subtle hover:bg-sand-light active:bg-sand transition-colors"
                >
                  <svg
                    className="h-3.5 w-3.5 text-forest"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="sm:hidden">Filter &amp; Sort</span>
                  <span className="hidden sm:inline">Refine</span>
                </button>
              </div>
            </div>

            {/* 3-Column Balanced Desktop Job Cards Grid (1-col on Mobile, 2-col on Tablet, 3-col on Desktop) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 items-stretch">
              {SAMPLE_LISTINGS.map((listing) => (
                <JobCard key={listing.id} listing={listing} />
              ))}
            </div>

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
