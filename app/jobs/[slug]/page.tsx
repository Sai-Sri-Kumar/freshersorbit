import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPublicJobBySlug } from "@/lib/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SimilarJobs, SimilarJobsLoading } from "@/components/similar-jobs";
import { JobSocialCard } from "@/components/job-social-card";
import { ShareJobButton } from "@/components/share-job-button";
import { formatKolkataDate } from "@/lib/helpers/date";
import { buildJobPostingJsonLd, serializeJobPostingJsonLd } from "@/lib/job-posting-jsonld";
import { fetchPublicRoleFamilyContext } from "@/lib/supabase/public-role-family";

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

  const roleFamily = job.roleFamilyId
    ? await fetchPublicRoleFamilyContext(job.roleFamilyId)
    : null;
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

        {/* JOB HERO SECTION */}
        <section className="bg-forest px-5 py-6 text-ivory sm:px-8 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-[1375px]">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ivory/75 mb-3">
                <Link href="/#jobs" className="underline underline-offset-2 hover:text-white">
                  Back to all opportunities
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ivory/75">

                <span>Opportunities</span>
                <span>/</span>
                <span>{job.company}</span>
                <span>/</span>
                <span className="font-medium text-ivory">{job.title}</span>
              </div>
            </nav>

            {/* Company and Job Title */}
            <div className="mb-5">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sage-soft text-xl font-semibold text-forest">
                  {job.initial}
                </div>

                <span className="text-[18px] font-semibold text-ivory">
                  {job.company}
                </span>

                <span className="rounded-full bg-sage-soft px-3 py-1 text-[11px] font-semibold text-forest">
                  Verified
                </span>

                {job.highlighted ? (
                  <span className="rounded-full bg-terracotta-soft px-3 py-1 text-[11px] font-semibold text-terracotta-dark">
                    Closing Soon
                  </span>
                ) : null}
              </div>

              <h1 className="max-w-5xl break-words font-serif text-3xl font-medium leading-tight tracking-tight text-ivory sm:text-4xl lg:text-5xl">
                {job.title}
              </h1>
            </div>

            {/* Job Information Panel */}
            <div className="flex flex-col gap-5 rounded-xl bg-[#FDFBF7] p-4 text-charcoal sm:p-5 lg:flex-row lg:items-center lg:justify-between">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
                <div>
                  <dt className="text-[10px] font-medium text-charcoal-muted">Location</dt>
                  <dd className="mt-1 text-sm font-semibold">{job.location || "Not disclosed"}</dd>
                </div>

                <div>
                  <dt className="text-[10px] font-medium text-charcoal-muted">Experience</dt>
                  <dd className="mt-1 text-sm font-semibold">{job.experienceRequired || "Not disclosed"}</dd>
                </div>

                <div>
                  <dt className="text-[10px] font-medium text-charcoal-muted">Salary</dt>
                  <dd className="mt-1 text-sm font-semibold">{job.compensationValue || "Not disclosed"}</dd>
                </div>

                <div>
                  <dt className="text-[10px] font-medium text-charcoal-muted">Type</dt>
                  <dd className="mt-1 text-sm font-semibold">{job.employmentType || "Not disclosed"}</dd>
                </div>
              </dl>

              <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                {canApply ? (
                  <a
                    href={job.officialApplicationUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#713F25] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5F351F] sm:flex-none"
                  >
                    Apply Now <span aria-hidden="true">→</span>
                  </a>
                ) : (
                  <span aria-disabled="true" className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center rounded-md bg-sand-light px-6 py-3 text-sm font-medium text-charcoal-muted sm:w-auto">
                    Application link unavailable
                  </span>
                )}

                <ShareJobButton title={job.title} company={job.company} />
              </div>
            </div>
          </div>
        </section >


        <div className="mx-auto grid w-full max-w-[1455px] grid-cols-1 items-start gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(280px,3fr)] lg:gap-8 lg:px-10 lg:py-10">
          <div className="min-w-0 space-y-5 sm:space-y-6">
            {/* A. Job Overview */}


            {/* B. Skills */}
            {job.skills.length > 0 ? (
              <section className="rounded-2xl border border-sand bg-[#fffefdff] p-5 shadow-subtle sm:p-7" aria-labelledby="skills-heading">
                <div className="flex items-center justify-between gap-3 border-b border-sand pb-3">
                  <h2 id="skills-heading" className="font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Skills For This Role</h2>
                  <span className="shrink-0 text-xs font-medium text-charcoal-muted">{job.skills.length} skills</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-4">{job.skills.map((skill) => <span key={skill} className="rounded-full border border-sand bg-[#eef3ec] px-3.5 py-2 text-xs font-medium text-charcoal">{skill}</span>)}</div>
              </section>
            ) : (
              <section className="rounded-2xl border border-sand bg-[#fffefdff] p-5 shadow-subtle sm:p-7" aria-labelledby="skills-heading">
                <h2 id="skills-heading" className="font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Skills For This Role</h2>
                <p className="mt-3 text-sm text-charcoal-muted">No skills were provided for this listing.</p>
              </section>
            )}

            {/* C. Job Description and its related detail lists */}
            <section className="space-y-5 rounded-2xl border border-sand bg-[#fffefdff] p-5 shadow-subtle sm:p-7" aria-labelledby="description-heading">
              <div>
                <h2 id="description-heading" className="mb-4 border-b border-sand pb-3 font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Job Description</h2>
                {roleDescription ? (
                  <div className="space-y-4 break-words text-sm leading-7 text-balck-muted sm:text-base">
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
                </div>
              ) : null}
              {keyResponsibilities.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
                  {keyResponsibilities.map((item, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 ${keyResponsibilities.length % 2 !== 0 &&
                        index === keyResponsibilities.length - 1
                        ? "sm:col-span-2"
                        : ""
                        }`}
                    >
                      <span className="mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 border-forest text-forest">
                        <svg
                          viewBox="0 0 22 23"
                          fill="none"
                          className="h-3 w-3"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        >
                          <path
                            d="m5 12 4 4L19 6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>

                      <p className="text-base leading-7 text-charcoal">{item}</p>
                    </div>
                  ))}
                </div>
              ) : null}
              {additionalQualificationParagraphs.length > 0 ? (
                <div className="space-y-2 text-base leading-7 text-charcoal">
                  <div className="border-t border-sand pt-4">
                    <h3 className="mb-3 text-base font-semibold text-charcoal">Additional Qualifications</h3>
                    {additionalQualificationParagraphs
                      .flatMap((paragraph) => paragraph.split(/\r?\n/))
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line, index) => (
                        <div key={index} className="flex items-start gap-3">
                          <span className="inline-block shrink-0 font-bold">•</span>
                          <span className="break-words">{line}</span>
                        </div>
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

            {roleFamily && roleFamily.careerGuides.length > 0 ? (
              <section className="rounded-xl border border-sage-soft bg-sage-light p-5 sm:p-6" aria-labelledby="role-family-guides-heading">
                <h2 id="role-family-guides-heading" className="font-serif text-xl font-medium text-forest sm:text-2xl">
                  Prepare for this role
                </h2>
                <p className="mt-2 text-sm leading-6 text-charcoal-muted">
                  Career guides for {roleFamily.name} roles, to help you get ready for the interview.
                </p>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {roleFamily.careerGuides.map((guide) => (
                    <li key={guide.slug}>
                      <article className="flex h-full flex-col rounded-lg border border-sand bg-[#fdfbf7] p-4">
                        <h3 className="font-serif text-base font-medium leading-snug text-forest">
                          {guide.title}
                        </h3>
                        <p className="mt-2 flex-1 text-sm leading-5 text-charcoal-muted">
                          {guide.shortDescription}
                        </p>
                        <Link
                          href={`/career-guides/${encodeURIComponent(guide.slug)}`}
                          className="mt-3 inline-flex min-h-8 items-center self-start text-sm font-medium text-forest hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                        >
                          Read guide <span className="ml-1" aria-hidden="true">→</span>
                        </Link>
                      </article>
                    </li>
                  ))}
                </ul>
                {roleFamily.careerGuideCount > roleFamily.careerGuides.length ? (
                  <Link
                    href={`/career-guides?role_family=${encodeURIComponent(roleFamily.id)}`}
                    className="mt-4 inline-flex min-h-8 items-center text-sm font-medium text-forest underline underline-offset-2 hover:text-forest-light focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                  >
                    View all {roleFamily.careerGuideCount} {roleFamily.name} career guides <span className="ml-1" aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </section>
            ) : null}

            {/* D. Eligibility */}
            <section className="rounded-2xl border border-sand bg-[#fffefdff] p-5 shadow-subtle sm:p-7" aria-labelledby="eligibility-heading">
              <h2 id="eligibility-heading" className="mb-4 border-b border-sand pb-3 font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Eligibility Criteria</h2>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Eligible Degrees</dt><dd className="mt-1 break-words text-charcoal">{job.eligibility || "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Target Batches</dt><dd className="mt-1 break-words font-medium text-charcoal">{job.targetBatches?.length ? `${job.targetBatches.join(", ")} Passing Out` : "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Academic Cutoff</dt><dd className="mt-1 break-words text-charcoal">{job.academicCutoff || "Not disclosed"}</dd></div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Active Backlogs</dt><dd className="mt-1 break-words text-charcoal">{job.activeBacklogsAllowed === null || job.activeBacklogsAllowed === undefined ? "Not specified" : job.activeBacklogsAllowed ? "Yes" : "No"}</dd></div>
              </dl>
            </section>

            {/* E. Compensation and timeline */}
            <section className="rounded-2xl border border-sand bg-[#fffefdff] p-5 shadow-subtle sm:p-7" aria-labelledby="compensation-heading">
              <h2 id="compensation-heading" className="mb-4 border-b border-sand pb-3 font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">Compensation &amp; Timeline</h2>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">{job.compensationLabel}</dt><dd className="mt-1 break-words font-semibold text-forest">{job.compensationValue || "Not disclosed"}</dd>{job.compensationDetails ? <dd className="mt-1 break-words text-xs leading-relaxed text-charcoal-muted">{job.compensationDetails}</dd> : null}</div>
                <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Application Deadline</dt><dd className="mt-1 font-medium text-charcoal">{job.deadline ? formatKolkataDate(job.deadline) : "Not disclosed"}</dd></div>
                <div className="sm:col-span-2"><dt className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Listing Source</dt><dd className="mt-1 break-words text-charcoal">{job.source || "Not disclosed"}</dd></div>
              </dl>
            </section>

            {/* F. Single application action at the bottom of job information */}
            <div>
              {canApply ? (
                <a href={job.officialApplicationUrl!} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#713F25] px-6 py-3 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-[#5F351F] sm:w-auto sm:min-w-56">Apply Now <span aria-hidden="true">→</span></a>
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

          {/* Right column contains social channels and Similar Jobs */}
          <aside className="min-w-0 lg:col-start-2 lg:row-start-1" aria-label="Social channels and related job recommendations">
            <JobSocialCard />
            <Suspense fallback={<SimilarJobsLoading />}><SimilarJobs job={job} /></Suspense>
          </aside>
        </div>
      </main >
      <SiteFooter />
    </div >
  );
}
