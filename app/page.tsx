import type { Metadata } from "next";
import { CategoryGrid } from "@/components/category-grid";
import { EditorialStandards } from "@/components/editorial-standards";
import { FilterChips } from "@/components/filter-chips";
import { JobDiscoveryProvider, JobFeed } from "@/components/job-discovery";
import { HomeCareerGuides } from "@/components/home-career-guides";
import { SearchForm } from "@/components/search-form";
import { SocialMediaCta } from "@/components/social-media-cta";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { parseEmploymentTypeUrl } from "@/lib/public-listings";
import { parseRoleFamilyFilter } from "@/lib/role-matching";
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
  const roleFamilyId = parseRoleFamilyFilter(requestedRole);
  const employmentTypeFilter = parseEmploymentTypeUrl(employmentType);
  const category = typeof params.category === "string" ? params.category : "";
  const activeFilter = remote
    ? "Remote Entry"
    : category === "non-it" ? "Non IT" : category === "it-software" ? "IT & Software" : "All Roles";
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
            className="border-b border-sand bg-forest px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12"
            aria-labelledby="hero-heading"
            data-purpose="hero-section"
          >
            <div className="mx-auto w-full max-w-[1375px]">              {/* Hero eyebrow */}
              <p className="mb-2 text-[11px] font-medium tracking-wide text-ivory/90 sm:text-xs">
                Curated Jobs &amp; Internships for Freshers
              </p>

              {/* Hero heading */}
              <h1
                id="hero-heading"
                className="mb-3 max-w-6xl font-serif text-[32px] leading-[1.12] font-medium tracking-tight text-ivory sm:text-4xl lg:text-[52px] lg:leading-[1.12]"
              >
                Find Your Next Verified Opportunity.
              </h1>

              {/* Supporting description */}
              <p className="mb-2 max-w-2xl text-sm leading-relaxed text-ivory/95 sm:text-base">
                Independent discovery platform linking Indian engineering &amp; degree freshers directly to
                official employer application portals.
              </p>
              <p className="mb-4 text-xs leading-relaxed text-ivory/90 sm:text-sm">
                Search by job title, role, company or skills, and filter by location or employment type.
              </p>

              {/* Search and filters retain their existing behaviour */}
              <div className="mb-3 w-full max-w-6xl">
                <SearchForm />
              </div>

              {/* Quick browse filters */}
              <div className="pt-0.5">
                <FilterChips includeNonIt />
              </div>
            </div>
          </section>

          {/* RECENTLY REVIEWED OPPORTUNITIES FEED */}
          <section
            id="jobs"
            className="px-5 py-6 sm:px-8 lg:px-10 lg:py-10"
            aria-labelledby="jobs-heading"
            data-purpose="job-feed-section"
          >
            <div className="mx-auto w-full max-w-[1375px]">              <JobFeed />

            </div>
          </section>
        </JobDiscoveryProvider>

        <HomeCareerGuides />
        <SocialMediaCta />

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
