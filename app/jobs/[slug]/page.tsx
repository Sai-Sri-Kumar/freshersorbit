import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
// Import Supabase fetch utility; fallback to sample listings if Supabase not configured
import { fetchJobs } from "@/lib/supabase/client";
import { SAMPLE_LISTINGS } from "@/lib/sample-listings";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
};




export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const jobs = await fetchJobs();
  const listings = jobs.length ? jobs : SAMPLE_LISTINGS;
  const job = listings.find((j) => j.slug === slug);

  if (!job) {
    return {
      title: "Listing Not Found — FreshersOrbit",
      description: "The requested opportunity listing could not be found.",
    };
  }

  return {
    title: `${job.title} at ${job.company} — FreshersOrbit`,
    description: `Illustrative preview of ${job.title} at ${job.company} (${job.location}) for ${job.eligibility}. Independent directory for Indian freshers.`,
  };
}

export default async function JobDetailPage({ params }: Props) {
  const { slug } = await params;
  const jobs = await fetchJobs();
  const listings = jobs.length ? jobs : SAMPLE_LISTINGS;
  const job = listings.find((j) => j.slug === slug);

  if (!job) {
    notFound();
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      {/* Top Editorial Notice Bar */}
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

      {/* Main Header */}
      <SiteHeader />

      <main className="flex-grow">
        {/* Navigation Breadcrumb Bar */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-sand bg-sand-light/40 px-4 py-3 sm:px-6 lg:px-8"
        >
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 text-xs">
            <Link
              href="/#jobs"
              className="inline-flex items-center gap-1.5 font-semibold text-forest hover:underline"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to all opportunities</span>
            </Link>
            <div className="hidden sm:flex items-center gap-1.5 text-charcoal-muted truncate">
              <span>Opportunities</span>
              <span>/</span>
              <span className="truncate">{job.company}</span>
              <span>/</span>
              <span className="text-charcoal font-medium truncate">{job.title}</span>
            </div>
          </div>
        </nav>

        {/* Content Container */}
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {/* Demonstration Notice Advisory */}
          <div className="mb-6 rounded-lg border border-sand bg-white p-3.5 shadow-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sand-light font-bold text-forest text-xs">
                i
              </span>
              <p className="text-charcoal leading-snug">
                <strong className="font-semibold">Illustrative Sample Listing:</strong> This detail card is
                presented for interface demonstration. It is not an active employer vacancy.
              </p>
            </div>
            <span className="shrink-0 self-start sm:self-center inline-flex items-center rounded bg-sand-light border border-sand px-2 py-0.5 text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
              Preview Mode
            </span>
          </div>

          {/* Role Header Banner Card */}
          <header className="mb-8 rounded-xl border border-sand bg-white p-5 sm:p-6 lg:p-8 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-sand">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-sand bg-sand-light text-xl font-bold text-forest shadow-subtle"
                  aria-hidden="true"
                >
                  {job.initial}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-base font-semibold text-charcoal">
                      {job.company}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sage">
                      <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 20 20" aria-label="Verified">
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Verified Recruiter
                    </span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-charcoal leading-tight">
                    {job.title}
                  </h1>
                </div>
              </div>

              {job.highlighted ? (
                <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-terracotta/20 bg-terracotta-soft px-3 py-1 text-xs font-semibold text-terracotta-dark shadow-subtle">
                  <span className="h-2 w-2 rounded-full bg-terracotta animate-pulse" />
                  Closing Soon
                </span>
              ) : (
                <span className="inline-flex items-center self-start rounded-md border border-sand bg-sand-light px-2.5 py-1 text-xs font-medium text-charcoal-muted">
                  {job.badge || "Verified Posting"}
                </span>
              )}
            </div>

            {/* Quick Metadata Ribbons */}
            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-charcoal-muted">
              <span className="flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-charcoal-muted"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <strong className="text-charcoal font-medium">{job.location}</strong>
              </span>

              <span className="flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-charcoal-muted"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <span>{job.employmentType}</span>
              </span>

              <span className="flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-charcoal-muted"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span>Batch: {job.batch.join(", ")}</span>
              </span>

              <span className="flex items-center gap-1.5 text-sage">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                <span>Reviewed: {job.reviewDate || "25 Oct 2026"}</span>
              </span>
            </div>
          </header>

          {/* 2-Column Broadsheet Layout (Desktop 8 / 4) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main Column: Specifications, Overview, Responsibilities, Selection */}
            <div className="lg:col-span-8 space-y-6">
              {/* Role Overview */}
              <section className="rounded-xl border border-sand bg-white p-6 shadow-subtle space-y-3">
                <h2 className="font-serif text-lg font-medium text-charcoal tracking-tight border-b border-sand pb-2">
                  Role Overview
                </h2>
                <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed">
                  {job.description}
                </p>
              </section>

              {/* Responsibilities */}
              {job.responsibilities && job.responsibilities.length > 0 ? (
                <section className="rounded-xl border border-sand bg-white p-6 shadow-subtle space-y-3">
                  <h2 className="font-serif text-lg font-medium text-charcoal tracking-tight border-b border-sand pb-2">
                    Key Responsibilities
                  </h2>
                  <ul className="space-y-2 text-xs sm:text-sm text-charcoal-muted list-disc pl-5">
                    {job.responsibilities.map((resp, i) => (
                      <li key={i} className="leading-relaxed">
                        {resp}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* Skills & Competencies */}
              <section className="rounded-xl border border-sand bg-white p-6 shadow-subtle space-y-3">
                <h2 className="font-serif text-lg font-medium text-charcoal tracking-tight border-b border-sand pb-2">
                  Required Competencies &amp; Skills
                </h2>
                <div className="flex flex-wrap gap-2 pt-1">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-sand bg-sand-light px-3 py-1 text-xs font-medium text-charcoal shadow-subtle"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>

              {/* Selection & Assessment Rounds */}
              {job.selectionProcess && job.selectionProcess.length > 0 ? (
                <section className="rounded-xl border border-sand bg-white p-6 shadow-subtle space-y-3">
                  <h2 className="font-serif text-lg font-medium text-charcoal tracking-tight border-b border-sand pb-2">
                    Selection &amp; Evaluation Process
                  </h2>
                  <ol className="space-y-3 text-xs sm:text-sm text-charcoal-muted list-decimal pl-5">
                    {job.selectionProcess.map((step, idx) => (
                      <li key={idx} className="leading-relaxed">
                        <strong className="text-charcoal font-semibold">Stage {idx + 1}:</strong> {step}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              {/* Editorial Verification Audit Information */}
              <section className="rounded-xl border border-sand bg-sand-light/50 p-6 shadow-subtle space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Editorial Verification Standard</span>
                </div>
                <p className="text-xs text-charcoal-muted leading-relaxed">
                  FreshersOrbit reviews portal link endpoints and criteria disclosures directly from official
                  corporate career systems. We strictly prohibit affiliate resume collection, referral brokers,
                  or paywalled registration forms.
                </p>
              </section>
            </div>

            {/* Sidebar Column: Eligibility Matrix, Application Box, & Metrics */}
            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              {/* Application CTA Card */}
              <div className="rounded-xl border border-sand bg-white p-5 shadow-card">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted block mb-1">
                  Application Action
                </span>
                <h3 className="font-serif text-lg font-medium text-charcoal mb-2">
                  Apply for this Role
                </h3>

                {/* Honest condition: only render functional link if verified official URL exists and is open */}
                {job.officialApplicationUrl && job.isOpen && !job.isIllustrative ? (
                  <a
                    href={job.officialApplicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-forest px-4 text-xs font-semibold text-white shadow-subtle hover:bg-forest-light transition-colors"
                  >
                    <span>Proceed to Official Portal</span>
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                ) : (
                  <div className="space-y-3">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-sand-light border border-sand px-4 text-xs font-medium text-charcoal-muted cursor-not-allowed"
                    >
                      <svg className="h-4 w-4 text-charcoal-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span>Application Action Disabled (Sample)</span>
                    </button>
                    <p className="text-[11px] text-charcoal-muted leading-snug">
                      This listing is an illustrative preview. Live application actions are only enabled when a verified corporate career URL is active.
                    </p>
                  </div>
                )}
              </div>

              {/* Eligibility & Cutoff Matrix */}
              <div className="rounded-xl border border-sand bg-white p-5 shadow-subtle space-y-3">
                <h3 className="font-serif text-base font-medium text-charcoal border-b border-sand pb-2">
                  Eligibility Criteria
                </h3>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      Target Batches
                    </dt>
                    <dd className="font-semibold text-charcoal mt-0.5">
                      {job.batch.join(", ")} Passing Out
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      Academic Cutoff
                    </dt>
                    <dd className="text-charcoal mt-0.5 leading-snug">
                      {job.educationCutoff || "Not disclosed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      Active Backlogs
                    </dt>
                    <dd className="text-charcoal mt-0.5 leading-snug">
                      {job.backlogsAllowed || "Not disclosed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      Eligible Degrees
                    </dt>
                    <dd className="text-charcoal font-medium mt-0.5">
                      {job.eligibility}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Compensation & Timelines */}
              <div className="rounded-xl border border-sand bg-white p-5 shadow-subtle space-y-3">
                <h3 className="font-serif text-base font-medium text-charcoal border-b border-sand pb-2">
                  Compensation &amp; Timeline
                </h3>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      {job.compensationLabel}
                    </dt>
                    <dd className="text-sm font-bold text-forest mt-0.5">
                      {job.compensationValue}
                    </dd>
                    {job.compensationDetails ? (
                      <p className="mt-1 text-[11px] text-charcoal-muted leading-tight">
                        {job.compensationDetails}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      Application Deadline
                    </dt>
                    <dd className="font-semibold text-charcoal mt-0.5">
                      {job.deadline || "Sample timeline"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold text-charcoal-muted uppercase tracking-wider">
                      Listing Source
                    </dt>
                    <dd className="text-charcoal mt-0.5">
                      {job.source || "Disclosed by employer"}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Back to Listings Action */}
              <div className="pt-2">
                <Link
                  href="/#jobs"
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-md border border-sand bg-white text-xs font-semibold text-charcoal hover:bg-sand-light transition-colors shadow-subtle"
                >
                  <span>Explore Other Opportunities</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}

