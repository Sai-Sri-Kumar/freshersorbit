import type { Metadata } from "next";
import { CategoryGrid } from "@/components/category-grid";
import { EditorialStandards } from "@/components/editorial-standards";
import { FilterChips } from "@/components/filter-chips";
import { JobDiscoveryProvider, JobFeed } from "@/components/job-discovery";
import { SearchForm } from "@/components/search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { parseEmploymentTypeUrl } from "@/lib/public-listings";
import { getRoleFamily } from "@/lib/role-matching";
import { fetchPublicJobsPage, type JobDiscoveryFilters, type PublicJobsPage } from "@/lib/supabase/client";


type HomeProps = {
  searchParams: Promise<{
    q?: string | string[];
    employment_type?: string | string[];
    remote?: string | string[];
    location?: string | string[];
    role?: string | string[];
    category?: string | string[];
  }>;
};

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const employmentType = typeof params.employment_type === "string" ? params.employment_type : null;
  const remote = params.remote === "true";
  const requestedLocation = typeof params.location === "string" ? params.location.toLowerCase() : "";
  const locationFilter = ["bengaluru", "hyderabad", "chennai", "pune", "vijayawada", "remote"].includes(requestedLocation)
    ? requestedLocation
    : "all";
  const requestedRole = typeof params.role === "string" ? params.role : "";
  const roleFamilyId = getRoleFamily(requestedRole)?.id ?? null;
  const employmentTypeFilter = parseEmploymentTypeUrl(employmentType);
  const category = typeof params.category === "string" ? params.category : "";
  const activeFilter = remote ? "Remote Entry" : category === "it-software" ? "IT & Software" : "All Roles";
  const initialFilters: JobDiscoveryFilters = {
    searchQuery: q,
    locationFilter,
    employmentTypeFilter,
    activeFilter,
    sortBy: "newest",
    roleFamilyId,
  };
  const initialQueryKey = JSON.stringify(initialFilters);
  let initialPage: PublicJobsPage | null = null;
  let initialLoadError = false;

  try {
    initialPage = await fetchPublicJobsPage(initialFilters, 0);
  } catch (error) {
    console.error("Error loading initial homepage jobs:", error);
    initialLoadError = true;
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-forest"
      >
        Skip to main content
      </a>

      {/* Main Site Header */}
      <SiteHeader />

      <main id="main-content" className="flex-grow">
        {/* Interactive Job Discovery Scope (Hero Search + Filter Chips + Opportunities Feed) */}
        <JobDiscoveryProvider
          key={initialQueryKey}
          initialSearchQuery={q}
          initialLocationFilter={locationFilter}
          initialEmploymentTypeFilter={employmentTypeFilter}
          initialActiveFilter={activeFilter}
          roleFamilyId={roleFamilyId}
          initialSortBy="newest"
          initialPage={initialPage}
          initialQueryKey={initialQueryKey}
          initialLoadError={initialLoadError}
        >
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

          {/* RECENTLY REVIEWED OPPORTUNITIES FEED */}
          <section
            id="jobs"
            className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
            aria-labelledby="jobs-heading"
            data-purpose="job-feed-section"
          >
            <div className="mx-auto max-w-[1200px]">
              <JobFeed />

            </div>
          </section>
        </JobDiscoveryProvider>

        {/* POPULAR CATEGORIES */}
        <CategoryGrid />

        {/* EDITORIAL VERIFICATION STANDARDS */}
        <EditorialStandards />

      </main>

      {/* COMPREHENSIVE BROADSHEET FOOTER */}
      <SiteFooter />
    </div>
  );
}
