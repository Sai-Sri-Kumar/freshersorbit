import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { FilterChips } from "@/components/filter-chips";
import { JobDiscoveryProvider, JobFeed } from "@/components/job-discovery";
import { SearchForm } from "@/components/search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getRoleFamily } from "@/lib/role-matching";
import { parseEmploymentTypeUrl } from "@/lib/public-listings";
import {
  fetchPublicJobSimilaritySourceBySlug,
  fetchSimilarJobsForSourcePage,
  type SimilaritySource,
} from "@/lib/supabase/similar-jobs";
import {
  fetchPublicJobsPage,
  type JobDiscoveryFilters,
  type PublicJobsPage,
} from "@/lib/supabase/client";

type SimilarJobsPageProps = {
  searchParams: Promise<{
    job?: string | string[];
    role?: string | string[];
    q?: string | string[];
    location?: string | string[];
    employment_type?: string | string[];
    remote?: string | string[];
    category?: string | string[];
  }>;
};

const getPublicSimilaritySource = cache(fetchPublicJobSimilaritySourceBySlug);

function firstParam(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value : null;
}

function parseLocation(value: string | null): string {
  const allowed = new Set(["bengaluru", "hyderabad", "chennai", "pune", "vijayawada", "remote"]);
  const normalized = value?.toLowerCase() ?? "";
  return allowed.has(normalized) ? normalized : "all";
}

function parseActiveFilter(remote: string | null, category: string | null): string {
  if (remote === "true") return "Remote Entry";
  if (category === "it-software") return "IT & Software";
  if (category === "internships") return "Graduate Internships";
  return "All Roles";
}

async function getRouteContext(params: Awaited<SimilarJobsPageProps["searchParams"]>): Promise<{
  source: SimilaritySource | null;
  sourceRequested: boolean;
}> {
  const sourceSlug = firstParam(params.job)?.trim() || null;
  const source = sourceSlug ? await getPublicSimilaritySource(sourceSlug) : null;
  return { source, sourceRequested: Boolean(sourceSlug) };
}

export async function generateMetadata({ searchParams }: SimilarJobsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const context = await getRouteContext(params);

  if (context.sourceRequested) {
    if (!context.source) {
      const title = "Similar Jobs | FreshersOrbit";
      const description = "Browse relevant public job opportunities on FreshersOrbit.";
      return {
        title,
        description,
        robots: { index: false, follow: false },
        openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description },
        twitter: { card: "summary", title, description },
      };
    }

    const title = `Jobs Similar to ${context.source.title} | FreshersOrbit`;
    const description = `Browse publicly eligible opportunities similar to ${context.source.title}.`;
    const canonical = `/jobs/similar?job=${encodeURIComponent(context.source.slug)}`;
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description, url: canonical },
      twitter: { card: "summary", title, description },
    };
  }

  const family = getRoleFamily(firstParam(params.role));

  if (!family) {
    const title = "Similar Jobs | FreshersOrbit";
    const description = "Browse verified, publicly eligible jobs grouped by related role titles.";
    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: {
        type: "website",
        siteName: "FreshersOrbit",
        locale: "en_IN",
        title,
        description,
      },
      twitter: { card: "summary", title, description },
    };
  }

  const title = `${family.heading} | FreshersOrbit`;
  const description = `Browse current, verified ${family.heading.toLowerCase()} and related opportunities on FreshersOrbit.`;
  const canonical = `/jobs/similar?role=${encodeURIComponent(family.id)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: "FreshersOrbit",
      locale: "en_IN",
      title,
      description,
      url: canonical,
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function SimilarJobsPage({ searchParams }: SimilarJobsPageProps) {
  const params = await searchParams;
  const context = await getRouteContext(params);
  const family = context.sourceRequested ? null : getRoleFamily(firstParam(params.role));
  const source = context.source;
  const hasValidContext = Boolean((context.sourceRequested && source) || family);
  let initialPage: PublicJobsPage | null = null;
  let initialQueryKey = "";
  let initialLoadError = false;

  if (hasValidContext) {
    const initialFilters: JobDiscoveryFilters = {
      searchQuery: firstParam(params.q)?.trim() ?? "",
      locationFilter: parseLocation(firstParam(params.location)),
      employmentTypeFilter: parseEmploymentTypeUrl(firstParam(params.employment_type)),
      activeFilter: parseActiveFilter(firstParam(params.remote), firstParam(params.category)),
      sortBy: source ? "relevance" : "newest",
      roleFamilyId: family?.id ?? null,
      recommendationSourceSlug: source?.slug,
    };
    initialQueryKey = JSON.stringify(initialFilters);
    try {
      initialPage = source
        ? await fetchSimilarJobsForSourcePage(source, 0, 12, initialFilters)
        : await fetchPublicJobsPage(initialFilters, 0);
    } catch (error) {
      console.error("Error loading initial similar jobs:", error);
      initialLoadError = true;
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />
      <main id="main-content" className="flex-grow">
        {hasValidContext ? (
          <JobDiscoveryProvider
            key={initialQueryKey}
            roleFamilyId={family?.id ?? null}
            recommendationSourceSlug={source?.slug}
            initialSearchQuery={firstParam(params.q)?.trim() ?? ""}
            initialLocationFilter={parseLocation(firstParam(params.location))}
            initialEmploymentTypeFilter={parseEmploymentTypeUrl(firstParam(params.employment_type))}
            initialActiveFilter={parseActiveFilter(firstParam(params.remote), firstParam(params.category))}
            initialSortBy={source ? "relevance" : "newest"}
            initialPage={initialPage}
            initialQueryKey={initialQueryKey}
            initialLoadError={initialLoadError}
          >
            <section className="border-b border-sand bg-ivory px-4 py-7 sm:px-6 sm:py-9 lg:px-8 lg:py-12">
              <div className="mx-auto max-w-[1200px]">
                <nav aria-label="Breadcrumb" className="mb-4 text-xs text-charcoal-muted">
                  <Link href="/" className="font-medium text-forest hover:underline">Home</Link>
                  <span aria-hidden="true" className="px-2">/</span>
                  <span aria-current="page">{source ? "Similar Jobs" : family?.heading}</span>
                </nav>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sage">
                  Similar opportunities
                </p>
                <h1 className="mb-3 font-serif text-3xl font-medium leading-tight tracking-tight text-charcoal sm:text-4xl">
                  {source ? `Jobs Similar to ${source.title}` : family?.heading}
                </h1>
                <p className="mb-5 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
                  {source
                    ? "Ranked by title, role and recorded-skill similarity. Use search and filters to narrow eligible results."
                    : "Browse current public listings grouped by related job-title wording. Use search and filters to narrow the results."}
                </p>
                <div className="mb-4 max-w-4xl">
                  <SearchForm />
                </div>
                <FilterChips />
              </div>
            </section>
            <section id="jobs" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10" aria-labelledby="jobs-heading">
              <div className="mx-auto max-w-[1200px]">
                <JobFeed heading={source ? "Recommended Jobs" : family?.heading} />
              </div>
            </section>
          </JobDiscoveryProvider>
        ) : (
          <section className="px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="mx-auto max-w-2xl rounded-xl border border-sand bg-white p-6 shadow-card sm:p-9">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-terracotta">
                Similar jobs
              </p>
              <h1 className="font-serif text-3xl font-medium tracking-tight text-charcoal">
                {context.sourceRequested ? "Source listing unavailable" : "Choose a recognized role family"}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
                {context.sourceRequested
                  ? "This job is no longer publicly available, so related recommendations cannot be shown."
                  : "This link is missing a valid role identifier. Open a job listing and use its “More jobs like this” section to browse a supported role family."}
              </p>
              <Link
                href="/#jobs"
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-5 py-2.5 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-forest-light"
              >
                Browse all opportunities
              </Link>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
