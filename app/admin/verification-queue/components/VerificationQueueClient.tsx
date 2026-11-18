"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AdminSidebar } from "@/components/admin-sidebar";
import VerificationQueueMetrics from "@/components/VerificationQueueMetrics";
import VerificationQueueFilterBar from "@/components/VerificationQueueFilterBar";
import JobReviewCard from "@/components/JobReviewCard";
import JobDetailDrawer from "@/components/JobDetailDrawer";
import { Job } from "@/lib/types/job";
import type { VerificationQueueMetrics as QueueMetrics } from "../queries";
import {
  isVerificationQueueCategory,
  type VerificationQueueCategory,
} from "@/lib/verification-queue";

interface VerificationQueueClientProps {
  initialJobs: Job[];
  metrics: QueueMetrics;
  totalCount: number;
  currentPage: number;
  pageSize: number;
}

function queueHref(query: string, category: VerificationQueueCategory, page: number): string {
  const params = new URLSearchParams();
  const normalizedQuery = query.trim();
  if (normalizedQuery) params.set("q", normalizedQuery);
  if (category !== "all") params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const serialized = params.toString();
  return `/admin/verification-queue${serialized ? `?${serialized}` : ""}`;
}

export default function VerificationQueueClient({
  initialJobs,
  metrics,
  totalCount,
  currentPage,
  pageSize,
}: VerificationQueueClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.get("q")?.trim() ?? "";
  const urlCategory = searchParams.get("category") ?? undefined;
  const selected = isVerificationQueueCategory(urlCategory) ? urlCategory : "all";
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleViewDetails = (job: Job) => {
    setSelectedJob(job);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedJob(null);
  };

  const updateJob = (updated: Job) => {
    setSelectedJob(updated);
    // Refreshes the current server-filtered page and its global exact metrics.
    router.refresh();
  };

  const changeCategory = (category: VerificationQueueCategory, currentQuery: string) => {
    router.push(queueHref(currentQuery, category, 1), { scroll: false });
  };

  const changeQuery = (nextQuery: string) => {
    const normalizedQuery = nextQuery.trim();
    const params = new URLSearchParams(searchParams.toString());
    if (normalizedQuery) params.set("q", normalizedQuery);
    else params.delete("q");
    params.delete("page");
    const serialized = params.toString();
    router.replace(`${pathname}${serialized ? `?${serialized}` : ""}`, { scroll: false });
  };

  const resetFilters = () => {
    router.push("/admin/verification-queue", { scroll: false });
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const firstResult = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastResult = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      <AdminSidebar />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-forest">
            Verification &amp; Expiry Operations
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-muted mt-2 max-w-2xl">
            Review job verification, monitor deadlines, and manage listing status.
          </p>

          <VerificationQueueMetrics
            attentionCount={metrics.attentionCount}
            verificationCount={metrics.verificationCount}
            deadlineCount={metrics.deadlineCount}
            expiredCount={metrics.expiredCount}
          />
          <VerificationQueueFilterBar
            selected={selected}
            setSelected={changeCategory}
            query={query}
            setQuery={changeQuery}
            resetFilters={resetFilters}
            key={`${query}:${selected}:${currentPage}`}
          />

          <div className="mt-8 space-y-6">
            {initialJobs.length > 0 ? (
              initialJobs.map((job) => (
                <JobReviewCard
                  key={job.id}
                  id={job.id}
                  jobTitle={job.title}
                  companyName={job.company_name}
                  location={job.location}
                  employmentType={job.employment_type}
                  verificationStatus={
                    job.verification_status === "unverified"
                      ? "Unverified"
                      : job.verification_status === "verified"
                      ? "Verified"
                      : job.verification_status === "needs_recheck"
                      ? "Needs Recheck"
                      : "Rejected"
                  }
                  publicationStatus={
                    job.publication_status === "draft"
                      ? "Draft"
                      : job.publication_status === "published"
                      ? "Published"
                      : job.publication_status === "closed"
                      ? "Closed"
                      : "Expired"
                  }
                  applicationDeadline={job.deadline ?? ""}
                  expiryDate={job.expires_at ?? undefined}
                  reason={""}
                  recommendedAction={""}
                  onViewDetails={() => handleViewDetails(job)}
                />
              ))
            ) : (
              <div className="text-center py-12">
                <p className="text-charcoal-muted mb-4">No jobs found.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-sm text-forest hover:underline"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>

          {totalCount > 0 && (
            <div className="mt-8 flex flex-col gap-4 border-t border-sand pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-charcoal-muted" aria-live="polite">
                Showing {firstResult}–{lastResult} of {totalCount} jobs
              </p>
              <nav className="flex items-center gap-3" aria-label="Verification queue pagination">
                {currentPage > 1 ? (
                  <Link
                    href={queueHref(query, selected, currentPage - 1)}
                    className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-charcoal hover:border-forest"
                  >
                    Previous
                  </Link>
                ) : (
                  <span className="rounded-md border border-sand bg-sand-light px-3 py-2 text-sm text-charcoal-muted" aria-disabled="true">
                    Previous
                  </span>
                )}
                <span className="text-sm text-charcoal-muted">Page {currentPage} of {totalPages}</span>
                {currentPage < totalPages ? (
                  <Link
                    href={queueHref(query, selected, currentPage + 1)}
                    className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-charcoal hover:border-forest"
                  >
                    Next
                  </Link>
                ) : (
                  <span className="rounded-md border border-sand bg-sand-light px-3 py-2 text-sm text-charcoal-muted" aria-disabled="true">
                    Next
                  </span>
                )}
              </nav>
            </div>
          )}
        </main>
      </div>

      {isDrawerOpen && selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          isOpen={isDrawerOpen}
          onClose={closeDrawer}
          onUpdateJob={updateJob}
        />
      )}
    </div>
  );
}
