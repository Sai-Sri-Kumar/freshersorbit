import Link from "next/link";
import { JobCard } from "@/components/job-card";
import type { PublicListing } from "@/lib/public-listings";
import { fetchSimilarJobsPage, type PublicJobsPage } from "@/lib/supabase/client";
import { matchRoleFamily } from "@/lib/role-matching";

function SimilarJobsFrame({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-labelledby="similar-jobs-heading"
      className="border-t border-sand bg-ivory px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
    >
      <div className="mx-auto max-w-[1200px]">
        <header className="mb-5">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-sage">
            Related opportunities
          </p>
          <h2 id="similar-jobs-heading" className="font-serif text-2xl font-medium tracking-tight text-charcoal sm:text-3xl">
            More jobs like this
          </h2>
        </header>
        {children}
      </div>
    </section>
  );
}

export function SimilarJobsLoading() {
  return (
    <SimilarJobsFrame>
      <div role="status" aria-live="polite" className="rounded-xl border border-sand bg-white p-6 text-sm text-charcoal-muted">
        Finding related opportunities…
      </div>
    </SimilarJobsFrame>
  );
}

export async function SimilarJobs({ job }: { job: PublicListing }) {
  const family = matchRoleFamily(job.title);
  if (!family) {
    return (
      <SimilarJobsFrame>
        <p role="status" className="rounded-xl border border-sand bg-white p-6 text-sm text-charcoal-muted">
          We don&apos;t have a confident title match for this role yet.
        </p>
      </SimilarJobsFrame>
    );
  }

  let page: PublicJobsPage;
  try {
    page = await fetchSimilarJobsPage(family.id, 0, 3, job.id);
  } catch (error) {
    console.error("Error loading similar jobs:", error);
    return (
      <SimilarJobsFrame>
        <p role="alert" className="rounded-xl border border-sand bg-white p-6 text-sm text-charcoal-muted">
          Similar opportunities are temporarily unavailable. Please try again later.
        </p>
      </SimilarJobsFrame>
    );
  }

  if (page.jobs.length === 0) {
    return (
      <SimilarJobsFrame>
        <p role="status" className="rounded-xl border border-sand bg-white p-6 text-sm text-charcoal-muted">
          No similar eligible opportunities are available right now.
        </p>
      </SimilarJobsFrame>
    );
  }

  return (
    <SimilarJobsFrame>
      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {page.jobs.slice(0, 3).map((similarJob) => (
          <JobCard key={similarJob.id} listing={similarJob} />
        ))}
      </div>
      {page.count > 3 ? (
        <div className="mt-5 flex justify-center">
          <Link
            href={`/jobs/similar?role=${family.id}`}
            prefetch={false}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-sand bg-white px-5 py-2.5 text-xs font-semibold text-forest shadow-subtle transition-colors hover:bg-sand-light"
          >
            Show more {family.heading.replace(/ Jobs$/, "").toLowerCase()}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : null}
    </SimilarJobsFrame>
  );
}
