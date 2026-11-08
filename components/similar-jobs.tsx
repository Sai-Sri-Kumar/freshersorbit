import Link from "next/link";
import { JobCard } from "@/components/job-card";
import type { PublicListing } from "@/lib/public-listings";
import { fetchSimilarJobsPage, type PublicJobsPage } from "@/lib/supabase/client";
import { matchRoleFamily } from "@/lib/role-matching";

function SimilarJobsFrame({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-labelledby="similar-jobs-heading"
      className="bg-transparent"
    >
      <div className="w-full">
        <header className="mb-4">
          <h2 id="similar-jobs-heading" className="font-serif text-xl font-medium tracking-tight text-charcoal sm:text-2xl">
            Similar Jobs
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
      <div className="grid grid-cols-1 items-stretch gap-4">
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
