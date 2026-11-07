"use client";

import React, { useState } from "react";
import { X, Archive, AlertTriangle } from "lucide-react";
import { Job } from "@/lib/types/job";
import { closeJob } from "@/app/admin/expiry-management/actions";

interface CloseJobModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedJob: Job) => void;
}

export const CloseJobModal: React.FC<CloseJobModalProps> = ({
  job,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !job) return null;

  const handleConfirmClose = async () => {
    setErrorMsg(null);
    setLoading(true);

    try {
      const updated = await closeJob(job.id);
      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : "Failed to close job listing.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#243D32]/50 transition-opacity backdrop-blur-xs"
        onClick={loading ? undefined : onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-job-modal-title"
        className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-sand p-6 text-charcoal font-sans"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-sand pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#F5E0DC] text-[#733514]">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="close-job-modal-title"
                className="font-serif text-xl sm:text-2xl font-semibold text-forest"
              >
                Close Job Listing
              </h2>
              <p className="text-xs text-charcoal-muted mt-0.5">
                Confirm listing closure and public visibility removal.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="text-charcoal-muted hover:text-charcoal disabled:opacity-50 p-1 rounded-md"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-4 space-y-4">
          {/* Listing summary box */}
          <div className="rounded-lg bg-[#FDFBF7] p-3.5 border border-sand text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-charcoal-muted">Job Title:</span>
              <span className="font-medium text-forest truncate max-w-[280px]">
                {job.title}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-charcoal-muted">Company:</span>
              <span className="font-medium text-charcoal">{job.company_name}</span>
            </div>
            <div className="flex justify-between border-t border-sand/60 pt-1.5">
              <span className="font-semibold text-charcoal-muted">Current Publication Status:</span>
              <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded bg-sand text-charcoal uppercase tracking-wider text-[10px]">
                {job.publication_status}
              </span>
            </div>
          </div>

          {/* Warning / Explanation Banner */}
          <div className="rounded-md bg-[#FDF3EE] border border-[#B66A45]/30 p-3.5 text-xs text-[#733514] flex items-start gap-2.5 leading-relaxed">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#B66A45]" />
            <div>
              <span className="font-semibold block text-[#733514] mb-0.5">
                Visibility Notice:
              </span>
              This listing will be marked as <strong className="font-bold">Closed</strong> and will no longer be publicly visible to candidates on FreshersOrbit. Its application deadline, verification status, and expiry date will be preserved, and the listing will remain accessible to administrators.
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="rounded-md bg-[#F5E0DC] p-3 text-xs text-[#733514] border border-[#733514]/20 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-sand">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-charcoal hover:text-forest transition-colors rounded-md border border-sand bg-white disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#733514] hover:bg-[#5A2910] transition-colors rounded-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>{loading ? "Closing Job…" : "Confirm Close Job"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CloseJobModal;

