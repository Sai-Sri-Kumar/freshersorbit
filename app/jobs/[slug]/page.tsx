import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPublicJobBySlug } from "@/lib/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SimilarJobs, SimilarJobsLoading } from "@/components/similar-jobs";
import { ShareJobButton } from "@/components/share-job-button";
import { formatKolkataDate } from "@/lib/helpers/date";
import { buildJobPostingJsonLd, serializeJobPostingJsonLd } from "@/lib/job-posting-jsonld";

export const dynamic = "force-dynamic";
const getPublicJob = cache(fetchPublicJobBySlug);

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = await getPublicJob(slug);
  if (!job) {
    return {
      title: "Listing Not Found — FreshersOrbit",
      description: "The requested opportunity listing could not be found.",
      robots: { index: false, follow: false },
    };
  }
  const title = `${job.title} at ${job.company} — FreshersOrbit`;
  const description = `${job.title} at ${job.company} in ${job.location}. Eligibility: ${job.eligibility}. Independent directory for Indian freshers.`;
  const canonical = `/jobs/${encodeURIComponent(job.slug)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      siteName: "FreshersOrbit",
      locale: "en_IN",
      title,
      description,
      url: canonical,
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function JobDetailPage({ params }: Props) {
  const { slug } = await params;
  const job = await getPublicJob(slug);
  if (!job) notFound();

  const jobPosting = buildJobPostingJsonLd(job);
  const canApply = Boolean(job.officialApplicationUrl && job.isOpen && !job.isIllustrative);
  const roleDescription = job.roleDescription?.trim() ?? "";
  const roleDescriptionParagraphs = roleDescription
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const keyResponsibilities = (job.keyResponsibilities ?? "")
    .split(/\r\n|\n|\r/)
    .map((responsibility) => responsibility.trim())
    .filter(Boolean);
  const additionalQualificationParagraphs = (job.additionalQualifications ?? "")
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      {jobPosting ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJobPostingJsonLd(jobPosting) }}
        />
      ) : null}
      <SiteHeader />
      <main className="flex-grow">
        <nav aria-label="Breadcrumb" className="border-b border-sand bg-sand-light/40 px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 text-xs">
            <Link href="/#jobs" className="inline-flex items-center gap-1.5 font-semibold text-forest hover:underline">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              <span>Back to all opportunities</span>
            </Link>
            <div className="hidden truncate sm:flex items-center gap-1.5 text-charcoal-muted">
              <span>Opportunities</span><span>/</span><span className="truncate">{job.company}</span><span>/</span><span className="truncate font-medium text-charcoal">{job.title}</span>
            </div>
          </div>
        </nav>

        <div className="mx-auto grid max-w-[1260px] grid-cols-1 items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(280px,3fr)] lg:gap-8 lg:px-8 lg:py-10">
          <div className="min-w-0 space-y-5 sm:space-y-6">
            {/* A. Job Overview */}
            <header className="rounded-2xl border border-sand bg-white p-5 shadow-card sm:p-7 lg:p-8">
              <div className="flex flex-col gap-4 border-sand pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sand bg-sand-light text-lg font-bold text-forest" aria-hidden="true">{job.initial}</div>
                  <div className="min-w-0">
                    <p className="mb-1 break-words text-sm font-semibold text-charcoal">{job.company}</p>
                    <h1 className="break-words font-serif text-3xl font-medium leading-tight tracking-tight text-charcoal sm:text-4xl">{job.title}</h1>
                  </div>
                </div>
                {job.highlighted ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-terracotta/20 bg-terracotta-soft px-3 py-1 text-xs font-semibold text-terracotta-dark"><span className="h-2 w-2 rounded-full bg-terracotta" />Closing Soon</span>
                ) : (
                  <span className="inline-flex shrink-0 self-start rounded-md border border-sand bg-sand-light px-2.5 py-1 text-xs font-medium text-charcoal-muted">{job.badge || "Verified Posting"}</span>
                )}
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-sand pt-4 sm:grid-cols-4 sm:gap-5">
                <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Location</dt><dd className="mt-1 break-words text-sm font-semibold text-charcoal">{job.location || "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Experience</dt><dd className="mt-1 text-sm font-semibold text-charcoal">Not disclosed</dd></div>
                <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Salary</dt><dd className="mt-1 break-words text-sm font-semibold text-charcoal">{job.compensationValue || "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Type</dt><dd className="mt-1 text-sm font-semibold text-charcoal">{job.employmentType || "Not disclosed"}</dd></div>
              </dl>
              <div className="flex flex-col gap-2 border-t border-sand pt-4 sm:flex-row sm:items-center">
                {canApply ? (
                  <a href={job.officialApplicationUrl!} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-forest px-5 py-3 text-sm font-semibold text-white shadow-subtle transition-all duration-150 ease-out hover:-translate-y-0.5 hover:bg-forest-light active:translate-y-0 sm:w-auto sm:min-w-40">Apply Now <span aria-hidden="true">→</span></a>
                ) : (
                  <span aria-disabled="true" className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center rounded-lg border border-sand bg-sand-light px-5 py-3 text-sm font-medium text-charcoal-muted sm:w-auto sm:min-w-40">Application link unavailable</span>
                )}
                <ShareJobButton title={job.title} company={job.company} />
              </div>
            </header>

            {/* B. Skills */}
            {job.skills.length > 0 ? (
              <section className="rounded-2xl border border-sand bg-white p-5 shadow-subtle sm:p-7" aria-labelledby="skills-heading">
                <div className="flex items-center justify-between gap-3 border-b border-sand pb-3">
                  <h2 id="skills-heading" className="font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Skills For This Role</h2>
                  <span className="shrink-0 text-xs font-medium text-charcoal-muted">{job.skills.length} skills</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-4">{job.skills.map((skill) => <span key={skill} className="rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-medium text-charcoal">{skill}</span>)}</div>
              </section>
            ) : (
              <section className="rounded-2xl border border-sand bg-white p-5 shadow-subtle sm:p-7" aria-labelledby="skills-heading">
                <h2 id="skills-heading" className="font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Skills For This Role</h2>
                <p className="mt-3 text-sm text-charcoal-muted">No skills were provided for this listing.</p>
              </section>
            )}

            {/* C. Job Description and its related detail lists */}
            <section className="space-y-5 rounded-2xl border border-sand bg-white p-5 shadow-subtle sm:p-7" aria-labelledby="description-heading">
              <div>
                <h2 id="description-heading" className="mb-4 border-b border-sand pb-3 font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Job Description</h2>
                {roleDescription ? (
                  <div className="space-y-4 break-words text-sm leading-7 text-charcoal-muted sm:text-base">
                    <h3 className="font-semibold text-charcoal">Role Description</h3>
                    {roleDescriptionParagraphs.map((paragraph, index) => (
                      <p key={`${index}-${paragraph}`} className="whitespace-pre-line">{paragraph}</p>
                    ))}
                  </div>
                ) : null}
              </div>
              {keyResponsibilities.length > 0 ? (
                <div className="border-t border-sand pt-4">
                  <h3 className="mb-3 text-base font-semibold text-charcoal">Key Responsibilities</h3>
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-charcoal-muted">{keyResponsibilities.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
                </div>
              ) : null}
              {additionalQualificationParagraphs.length > 0 ? (
                <div className="border-t border-sand pt-4">
                  <h3 className="mb-3 text-base font-semibold text-charcoal">Additional Qualifications</h3>
                  <div className="space-y-3 break-words text-sm leading-7 text-charcoal-muted sm:text-base">
                    {additionalQualificationParagraphs.map((paragraph, index) => (
                      <p key={`${index}-${paragraph}`} className="whitespace-pre-line">{paragraph}</p>
                    ))}
                  </div>
                </div>
              ) : null}
              {!roleDescription && keyResponsibilities.length === 0 ? (
                <p className="text-sm leading-relaxed text-charcoal-muted">No job description or responsibilities were provided for this listing.</p>
              ) : null}
              {job.selectionProcess?.length ? (
                <div className="border-t border-sand pt-4">
                  <h3 className="mb-3 text-base font-semibold text-charcoal">Selection &amp; Evaluation Process</h3>
                  <ol className="list-decimal space-y-2 pl-5 text-sm leading-7 text-charcoal-muted">{job.selectionProcess.map((item, index) => <li key={`${index}-${item}`}><strong className="text-charcoal">Stage {index + 1}:</strong> {item}</li>)}</ol>
                </div>
              ) : null}
            </section>

            {/* D. Eligibility */}
            <section className="rounded-2xl border border-sand bg-white p-5 shadow-subtle sm:p-7" aria-labelledby="eligibility-heading">
              <h2 id="eligibility-heading" className="mb-4 border-b border-sand pb-3 font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Eligibility Criteria</h2>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Eligible Degrees</dt><dd className="mt-1 break-words text-charcoal">{job.eligibility || "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Target Batches</dt><dd className="mt-1 break-words font-medium text-charcoal">{job.batch.length ? `${job.batch.join(", ")} Passing Out` : "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Academic Cutoff</dt><dd className="mt-1 break-words text-charcoal">{job.educationCutoff || "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Active Backlogs</dt><dd className="mt-1 break-words text-charcoal">{job.backlogsAllowed || "Not disclosed"}</dd></div>
              </dl>
            </section>

            {/* E. Compensation and timeline */}
            <section className="rounded-2xl border border-sand bg-white p-5 shadow-subtle sm:p-7" aria-labelledby="compensation-heading">
              <h2 id="compensation-heading" className="mb-4 border-b border-sand pb-3 font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Compensation &amp; Timeline</h2>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">{job.compensationLabel}</dt><dd className="mt-1 break-words font-semibold text-forest">{job.compensationValue || "Not disclosed"}</dd>{job.compensationDetails ? <dd className="mt-1 break-words text-xs leading-relaxed text-charcoal-muted">{job.compensationDetails}</dd> : null}</div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Application Deadline</dt><dd className="mt-1 font-medium text-charcoal">{job.deadline ? formatKolkataDate(job.deadline) : "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Listing Source</dt><dd className="mt-1 break-words text-charcoal">{job.source || "Not disclosed"}</dd></div>
              </dl>
            </section>

            {/* F. Single application action at the bottom of job information */}
            <div>
              {canApply ? (
                <a href={job.officialApplicationUrl!} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-forest px-6 py-3 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-forest-light sm:w-auto sm:min-w-56">Apply Now <span aria-hidden="true">→</span></a>
              ) : (
                <span aria-disabled="true" className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-lg border border-sand bg-sand-light px-6 py-3 text-sm font-medium text-charcoal-muted sm:w-auto sm:min-w-56">Application link unavailable</span>
              )}
              <p className="mt-3 text-xs text-charcoal-muted">
                Spotted an issue with this listing?{" "}
                <Link href="/contact#report-a-listing" className="font-medium text-forest underline underline-offset-2 hover:text-forest-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                  Report this listing
                </Link>
                .
              </p>
            </div>
          </div>

          {/* Right column contains Similar Jobs only */}
          <aside className="min-w-0 lg:col-start-2 lg:row-start-1" aria-label="Related job recommendations">
            <Suspense fallback={<SimilarJobsLoading />}><SimilarJobs job={job} /></Suspense>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
