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

      <aside
        aria-label="Preview notice"
        className="border-b border-forest/30 bg-forest-deep px-4 py-1.5 text-[11px] font-normal text-sand-light sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2">
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sage-soft"
              aria-hidden="true"
            />
            <span className="font-medium tracking-tight text-white">
              Interface preview
            </span>
            <span className="hidden text-sand-light/60 sm:inline">
              · Independent directory for Indian freshers
            </span>
          </p>
          <span className="shrink-0 text-[10px] text-sand-light/75">
            October 2026
          </span>
        </div>
      </aside>

      <SiteHeader />

      <main id="main-content" className="flex-grow">
        <section
          className="border-b border-sand bg-ivory px-4 pt-6 pb-6 sm:px-6 lg:px-8"
          aria-labelledby="hero-heading"
        >
          <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-sage/20 bg-sage-soft px-2.5 py-1 text-[11px] font-medium text-forest">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-forest"
                  aria-hidden="true"
                />
                Curated IT jobs and internships for freshers
              </p>
              <h1
                id="hero-heading"
                className="mb-3 font-serif text-[28px] leading-[1.2] font-medium tracking-tight text-charcoal md:text-5xl md:leading-[1.15]"
              >
                Find your next{" "}
                <span className="text-forest italic">verified opportunity.</span>
              </h1>
              <p className="mb-5 max-w-md text-[13px] leading-relaxed text-charcoal-muted md:text-base">
                Independent discovery for Indian engineering and degree freshers,
                designed to point applicants toward official employer portals.
                Live search is not connected on this preview.
              </p>
              <SearchForm />
              <div className="mt-4 lg:hidden">
                <FilterChips />
              </div>
            </div>
            <p className="hidden max-w-sm text-sm leading-relaxed text-charcoal-muted lg:col-span-5 lg:block">
              Cards below are layout samples. They are not current vacancies and
              do not include application buttons.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-between border-b border-sand bg-sand-light/60 px-4 py-2 text-[11px] text-charcoal-muted sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3">
            <p className="flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-forest"
                aria-hidden="true"
              />
              <span className="font-medium text-charcoal">
                Homepage layout preview
              </span>
            </p>
            <span>Independent editorial directory</span>
          </div>
        </section>

        <section
          id="jobs"
          className="px-4 py-6 sm:px-6 lg:px-8"
          aria-labelledby="jobs-heading"
        >
          <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-12">
            <aside className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-24 rounded-lg border border-sand bg-white p-4 shadow-subtle">
                <h2 className="font-serif text-lg font-medium tracking-tight text-charcoal">
                  Filters
                </h2>
                <p className="mt-1 mb-4 text-[11px] text-charcoal-muted">
                  Filter and sort controls are not implemented. Chips are shown
                  for layout only.
                </p>
                <FilterChips layout="stacked" />
              </div>
            </aside>

            <div className="min-w-0 lg:col-span-8">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-sage uppercase">
                    <svg
                      className="h-3.5 w-3.5"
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
                    Illustrative layout
                  </p>
                  <h2
                    id="jobs-heading"
                    className="font-serif text-lg font-medium tracking-tight text-charcoal md:text-2xl"
                  >
                    Sample listing cards
                  </h2>
                </div>
                <button
                  type="button"
                  disabled
                  title="Filter and sort are not implemented yet"
                  className="inline-flex items-center gap-1 rounded-md border border-sand bg-white px-2.5 py-1.5 text-xs font-medium text-charcoal shadow-subtle disabled:cursor-not-allowed disabled:opacity-70"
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
                  <span>Filter & sort</span>
                </button>
              </div>

              <div className="grid gap-3.5">
                {SAMPLE_LISTINGS.map((listing) => (
                  <JobCard key={listing.id} listing={listing} />
                ))}
              </div>

              <div className="mt-5 text-center">
                <p className="flex h-11 w-full items-center justify-center rounded-md border border-sand bg-white text-xs font-medium text-charcoal-muted shadow-subtle">
                  Full listings index is not available yet
                </p>
                <p className="mt-2 text-[10px] text-charcoal-muted">
                  Sample listings shown for interface demonstration. They are
                  not live vacancies.
                </p>
              </div>
            </div>
          </div>
        </section>

        <CategoryGrid />
        <EditorialStandards />
        <CommunityNotice />
        <ResourceGuides />
      </main>

      <SiteFooter />
    </div>
  );
}
