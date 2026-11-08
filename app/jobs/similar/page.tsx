import type { Metadata } from "next";
import Link from "next/link";
import { FilterChips } from "@/components/filter-chips";
import { JobDiscoveryProvider, JobFeed } from "@/components/job-discovery";
import { SearchForm } from "@/components/search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getRoleFamily } from "@/lib/role-matching";

export const metadata: Metadata = {
  title: "Similar Jobs | FreshersOrbit",
  description: "Browse verified, publicly eligible jobs grouped by related role titles.",
};

type SimilarJobsPageProps = {
  searchParams: Promise<{ role?: string | string[] }>;
};

export default async function SimilarJobsPage({ searchParams }: SimilarJobsPageProps) {
  const params = await searchParams;
  const roleParam = typeof params.role === "string" ? params.role : null;
  const family = getRoleFamily(roleParam);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />
      <main id="main-content" className="flex-grow">
        {family ? (
          <JobDiscoveryProvider roleFamilyId={family.id}>
            <section className="border-b border-sand bg-ivory px-4 py-7 sm:px-6 sm:py-9 lg:px-8 lg:py-12">
              <div className="mx-auto max-w-[1200px]">
                <nav aria-label="Breadcrumb" className="mb-4 text-xs text-charcoal-muted">
                  <Link href="/" className="font-medium text-forest hover:underline">Home</Link>
                  <span aria-hidden="true" className="px-2">/</span>
                  <span aria-current="page">{family.heading}</span>
                </nav>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sage">
                  Similar opportunities
                </p>
                <h1 className="mb-3 font-serif text-3xl font-medium leading-tight tracking-tight text-charcoal sm:text-4xl">
                  {family.heading}
                </h1>
                <p className="mb-5 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
                  Browse current public listings grouped by related job-title wording. Use search and filters to narrow the results.
                </p>
                <div className="mb-4 max-w-4xl">
                  <SearchForm />
                </div>
                <FilterChips />
              </div>
            </section>
            <section id="jobs" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10" aria-labelledby="jobs-heading">
              <div className="mx-auto max-w-[1200px]">
                <JobFeed heading={family.heading} />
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
                Choose a recognized role family
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
                This link is missing a valid role identifier. Open a job listing and use its “More jobs like this” section to browse a supported role family.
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
