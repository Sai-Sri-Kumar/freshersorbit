"use client";

import React, { useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import VerificationQueueMetrics from "@/components/VerificationQueueMetrics";
import VerificationQueueFilterBar from "@/components/VerificationQueueFilterBar";
import JobReviewCard from "@/components/JobReviewCard";
import JobDetailDrawer from "@/components/JobDetailDrawer";
import { Job } from "@/lib/types/job";
import {
  isDeadlineApproaching,
  isJobExpired,
} from "@/lib/helpers/date";
import {
  jobsNeedingAttention,
  countNeedsVerification,
  countDeadlineApproaching,
  countExpiredJobs,
} from "@/lib/helpers/metrics";

// Props receive the jobs fetched server‑side
interface VerificationQueueClientProps {
  initialJobs: Job[];
}

export default function VerificationQueueClient({
  initialJobs,
}: VerificationQueueClientProps) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);

  // Helper to update a job in local state after any mutation (later)
  const updateJob = (updated: Job) => {
    setJobs((prev) =>
      prev.map((j) => (j.id === updated.id ? updated : j))
    );
    setSelectedJob((prev) => (prev?.id === updated.id ? updated : prev));
  };

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<
    | "All Jobs"
    | "Needs Verification"
    | "Needs Recheck"
    | "Deadline Approaching"
    | "Expired Jobs"
  >("All Jobs");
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

  const resetFilters = () => {
    setSelected("All Jobs");
    setQuery("");
  };

  // Filtering based on selected category and search query
  const filteredData = jobs.filter((job) => {
    const matchesCategory = (() => {
      switch (selected) {
        case "All Jobs":
          return true;
        case "Needs Verification":
          return job.verification_status === "unverified";
        case "Needs Recheck":
          return job.verification_status === "needs_recheck";
        case "Deadline Approaching":
          return isDeadlineApproaching(job.deadline);
        case "Expired Jobs":
          return isJobExpired(job);
        default:
          return true;
      }
    })();

    const matchesSearch = query
      ? job.title.toLowerCase().includes(query.toLowerCase()) ||
        job.company_name.toLowerCase().includes(query.toLowerCase())
      : true;

    return matchesCategory && matchesSearch;
  });

  // Metric values derived from the current job list
  const attentionCount = jobsNeedingAttention(jobs);
  const verificationCount = countNeedsVerification(jobs);
  const deadlineCount = countDeadlineApproaching(jobs);
  const expiredCount = countExpiredJobs(jobs);

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      {/* Sidebar Navigation */}
      <AdminSidebar />

      {/* Main Content Pane */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Operational Header */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-forest">
            Verification &amp; Expiry Operations
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-muted mt-2 max-w-2xl">
            Review job verification, monitor deadlines, and manage listing status.
          </p>

          {/* Pass computed metrics to the Metrics component */}
          <VerificationQueueMetrics
            attentionCount={attentionCount}
            verificationCount={verificationCount}
            deadlineCount={deadlineCount}
            expiredCount={expiredCount}
          />
          <VerificationQueueFilterBar
            selected={selected}
            setSelected={setSelected}
            query={query}
            setQuery={setQuery}
            resetFilters={resetFilters}
          />

          {/* Job cards list */}
          <div className="mt-8 space-y-6">
            {filteredData.length > 0 ? (
              filteredData.map((job) => (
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
        </main>
      </div>

      {/* Drawer */}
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

