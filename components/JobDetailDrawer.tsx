"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { JobReviewData } from "@/components/JobReviewCard";
import { Job } from "@/lib/types/job";
import { useRouter } from "next/navigation";

import {
  verifyJob,
  markForRecheck,
  rejectJob,
  publishJob,
} from "@/app/admin/verification-queue/actions";
import { getPublishIneligibilityReason } from "@/lib/helpers/date";

// Helper to map a Job (from Supabase) to the UI's JobReviewData shape
const mapJobToReviewData = (job: Job): JobReviewData => {
  return {
    id: job.id,
    jobTitle: job.title,
    companyName: job.company_name,
    location: job.location,
    employmentType: job.employment_type,
    verificationStatus: (() => {
      switch (job.verification_status) {
        case "verified":
          return "Verified";
        case "unverified":
          return "Unverified";
        case "needs_recheck":
          return "Needs Recheck";
        case "rejected":
          return "Rejected";
        default:
          return "Unverified";
      }
    })(),
    publicationStatus: (() => {
      switch (job.publication_status) {
        case "published":
          return "Published";
        case "draft":
          return "Draft";
        case "closed":
          return "Closed";
        case "expired":
          return "Expired";
        default:
          return "Draft";
      }
    })(),
    applicationDeadline: job.deadline ?? "",
    expiryDate: job.expires_at ?? undefined,
    reason: undefined,
    recommendedAction: undefined,
    sourceUrl: job.source_url ?? undefined,
    applicationUrl: job.application_url ?? undefined,
    eligibility: job.eligibility ?? undefined,
    skills: job.skills ?? undefined,
    salary:
      job.salary_min && job.salary_max
        ? `${job.salary_min}-${job.salary_max} ${job.salary_currency}`
        : undefined,
    lastVerifiedDate: job.verified_at ?? undefined,
  };
};

interface Props {
  job: Job;
  isOpen: boolean;
  onClose: () => void;
  onUpdateJob: (job: Job) => void;
}

export const JobDetailDrawer: React.FC<Props> = ({
  job,
  isOpen,
  onClose,
  onUpdateJob,
}) => {
  const backdropRef = useRef<HTMLDivElement>(null);

  // Close on Escape key and prevent background scroll
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  const review = mapJobToReviewData(job);
  const {
    jobTitle,
    companyName,
    location,
    employmentType,
    verificationStatus,
    publicationStatus,
    applicationDeadline,
    expiryDate,
    reason,
    recommendedAction,
    sourceUrl,
    applicationUrl,
    eligibility,
    skills,
    salary,
    lastVerifiedDate,
    id,
  } = review;

  const [verifyLoading, setVerifyLoading] = useState(false);
  const [recheckLoading, setRecheckLoading] = useState(false);
  const [rejectLoading, setRejectLoading] = useState(false);
  const [publishLoading, setPublishLoading] = useState(false);

  const isAnyActionLoading =
    verifyLoading || recheckLoading || rejectLoading || publishLoading;

  const publishIneligibility = getPublishIneligibilityReason(job);
  const isPublishDisabled = publishIneligibility !== null || isAnyActionLoading;

  // Action handlers – Verify (server action)
  const handleVerify = async () => {
    if (verificationStatus === "Verified") {
      alert("Job is already verified");
      return;
    }
    setVerifyLoading(true);
    try {
      const updated = await verifyJob(id);
      onUpdateJob(updated);
      alert("Job verified");
    } catch (e: unknown) {
      console.error(e);
      const message = e instanceof Error ? e.message : String(e);
      alert(message ?? "Failed to verify job");
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleMarkRecheck = async () => {
    if (verificationStatus === "Needs Recheck") {
      alert("Job is already marked for recheck");
      return;
    }
    setRecheckLoading(true);
    try {
      const updated = await markForRecheck(id);
      onUpdateJob(updated);
      alert("Job marked for recheck");
    } catch (e: unknown) {
      console.error(e);
      const message = e instanceof Error ? e.message : String(e);
      alert(message ?? "Failed to mark job for recheck");
    } finally {
      setRecheckLoading(false);
    }
  };

  const handleReject = async () => {
    if (verificationStatus === "Rejected") {
      alert("Job is already rejected");
      return;
    }
    const confirmed = window.confirm(
      `Reject "${jobTitle}" at ${companyName}?\n\nRejection will set the verification status to Rejected. It will not delete the listing or modify publication status.\n\nClick OK to confirm rejection, or Cancel to keep the current status.`
    );
    if (!confirmed) {
      return;
    }
    setRejectLoading(true);
    try {
      const updated = await rejectJob(id);
      onUpdateJob(updated);
      alert("Job rejected");
    } catch (e: unknown) {
      console.error(e);
      const message = e instanceof Error ? e.message : String(e);
      alert(message ?? "Failed to reject job");
    } finally {
      setRejectLoading(false);
    }
  };

  const handlePublish = async () => {
    if (job.publication_status === "published") {
      alert("Job is already published");
      return;
    }
    if (publishIneligibility) {
      alert(`Cannot publish: ${publishIneligibility}`);
      return;
    }

    const confirmed = window.confirm(
      `Publish "${jobTitle}" at ${companyName}?\n\nThis will publish the listing and make it publicly visible to all candidates on FreshersOrbit.\n\nClick OK to confirm publication, or Cancel to keep the current status.`
    );
    if (!confirmed) {
      return;
    }

    setPublishLoading(true);
    try {
      const updated = await publishJob(id);
      onUpdateJob(updated);
      alert("Job published successfully");
    } catch (e: unknown) {
      console.error(e);
      const message = e instanceof Error ? e.message : String(e);
      alert(message ?? "Failed to publish job");
    } finally {
      setPublishLoading(false);
    }
  };

  const router = useRouter();
  const handleEdit = () => {
    router.push(`/admin/jobs/${id}/edit`);
  };
  const handlePreview = () => {
    if (sourceUrl) window.open(sourceUrl, "_blank");
    else alert("No public URL available for preview");
  };

  const renderField = (label: string, value?: React.ReactNode) => (
    <div className="flex justify-between py-1">
      <span className="font-medium text-charcoal">{label}</span>
      <span className="text-charcoal-muted">{value ?? "Not provided"}</span>
    </div>
  );

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-[#243D32]/40 transition-opacity"
        onClick={onClose}
        aria-label="Close drawer backdrop"
      />
      {/* Drawer */}
      <aside
        className="fixed inset-y-0 right-0 bg-white w-full md:w-[42vw] max-w-[640px] h-[100dvh] flex flex-col shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-charcoal-muted">
          <h2 id="drawer-title" className="text-lg font-medium text-forest">
            Job Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-charcoal hover:text-forest"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {/* Content (scrollable) */}
        <div className="p-4 overflow-y-auto" style={{ height: "calc(100% - 8rem)" }}>
          {/* Header */}
          <div className="mb-4">
            <h3 className="text-xl font-semibold text-forest">{jobTitle}</h3>
            <p className="text-sm text-charcoal-muted">{companyName}</p>
            <div className="flex space-x-2 mt-2">
              <span
                className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${
                  verificationStatus === "Verified"
                    ? "bg-forest text-white"
                    : verificationStatus === "Unverified"
                    ? "bg-ivory text-charcoal border border-charcoal-muted"
                    : verificationStatus === "Needs Recheck"
                    ? "bg-sage text-forest"
                    : "bg-terracotta-100 text-terracotta-800"
                }`}
              >
                {verificationStatus}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${
                  publicationStatus === "Published"
                    ? "bg-ivory text-charcoal"
                    : publicationStatus === "Draft"
                    ? "bg-sage text-forest"
                    : publicationStatus === "Closed"
                    ? "bg-charcoal text-white"
                    : "bg-terracotta-100 text-terracotta-800"
                }`}
              >
                {publicationStatus}
              </span>
            </div>
          </div>
          {/* Job Information */}
          <section className="mb-6">
            <h4 className="text-sm font-medium text-charcoal mb-2">Job Information</h4>
            {renderField("Location", location)}
            {renderField("Employment Type", employmentType)}
            {renderField("Eligibility", eligibility)}
            {renderField("Skills", skills?.join(", "))}
            {renderField("Salary", salary)}
            {renderField("Application Deadline", applicationDeadline)}
            {renderField("Expiry Date", expiryDate)}
          </section>
          {/* Application Information */}
          <section className="mb-6">
            <h4 className="text-sm font-medium text-charcoal mb-2">Application Information</h4>
            {renderField(
              "Source URL",
              sourceUrl ? (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="text-forest underline">
                  {sourceUrl}
                </a>
              ) : undefined
            )}
            {renderField(
              "Application URL",
              applicationUrl ? (
                <a href={applicationUrl} target="_blank" rel="noopener noreferrer" className="text-forest underline">
                  {applicationUrl}
                </a>
              ) : undefined
            )}
          </section>
          {/* Verification Assessment */}
          <section className="mb-6">
            <h4 className="text-sm font-medium text-charcoal mb-2">Verification Assessment</h4>
            {renderField("Reason", reason)}
            {renderField("Recommended Action", recommendedAction)}
            {renderField("Last Verified", lastVerifiedDate)}
          </section>
        </div>
        {/* Footer – fixed */}
        <div className="p-4 border-t border-charcoal-muted flex-shrink-0 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleVerify}
                disabled={isAnyActionLoading}
                className="px-4 py-2 bg-forest text-white rounded hover:bg-forest-dark disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {verifyLoading ? "Verifying…" : "Verify Job"}
              </button>
              <button
                type="button"
                onClick={handleMarkRecheck}
                disabled={isAnyActionLoading}
                className="px-4 py-2 bg-sage text-forest rounded hover:bg-sage-dark disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {recheckLoading ? "Marking…" : "Mark for Recheck"}
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={isAnyActionLoading}
                className="px-4 py-2 bg-tertiary-100 text-terracotta-800 rounded hover:bg-tertiary-200 disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {rejectLoading ? "Rejecting…" : "Reject Job"}
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishDisabled}
                title={publishIneligibility ?? undefined}
                className={`px-4 py-2 ${
                  isPublishDisabled
                    ? "bg-charcoal-muted text-white cursor-not-allowed opacity-75"
                    : "bg-forest text-white hover:bg-forest-dark"
                } rounded`}
              >
                {publishLoading ? "Publishing…" : "Publish Job"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={handleEdit}
                className="px-4 py-2 border border-forest text-forest rounded hover:bg-forest hover:text-white"
              >
                Edit Job
              </button>
              <button
                type="button"
                onClick={handlePreview}
                className="px-4 py-2 bg-ivory text-forest rounded hover:bg-ivory-dark"
              >
                Preview Listing
              </button>
            </div>
          </div>
          {publishIneligibility && (
            <p className="text-xs text-charcoal-muted mt-2">
              Publishing unavailable: {publishIneligibility}
            </p>
          )}
        </div>
      </aside>
    </>
  );
};

export default JobDetailDrawer;
