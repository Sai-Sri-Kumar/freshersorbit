"use client";

import React, { useState } from "react";
import { X, Calendar, AlertCircle, CheckCircle2 } from "lucide-react";
import { Job } from "@/lib/types/job";
import { formatKolkataDateTime } from "@/lib/helpers/date";
import { setJobExpiry, extendJobExpiry } from "@/app/admin/expiry-management/actions";

interface ExpiryDateModalProps {
  job: Job | null;
  mode: "set" | "extend";
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedJob: Job) => void;
}

/** Formats date into YYYY-MM-DDTHH:mm for Asia/Kolkata (+05:30) */
function toKolkataDatetimeLocal(d: Date): string {
  const kolkataOffsetMs = 330 * 60 * 1000;
  const kolkataDate = new Date(d.getTime() + kolkataOffsetMs);
  return kolkataDate.toISOString().slice(0, 16);
}

/** Converts "YYYY-MM-DDTHH:mm" to Date object in Asia/Kolkata */
function fromKolkataDatetimeLocal(val: string): Date {
  return new Date(`${val}:00+05:30`);
}

function checkIsFuture(targetMs: number): boolean {
  return targetMs > Date.now();
}

function computeDefaultDatetime(job: Job, mode: "set" | "extend"): string {
  const now = new Date();

  if (mode === "extend" && job.expires_at) {
    const currentExpiry = new Date(job.expires_at);
    const baseMs = Math.max(currentExpiry.getTime(), now.getTime());
    const defaultDate = new Date(baseMs + 7 * 24 * 60 * 60 * 1000);
    return toKolkataDatetimeLocal(defaultDate);
  }

  // Set Expiry: default to +30 days from now
  const defaultDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return toKolkataDatetimeLocal(defaultDate);
}

interface DialogProps {
  job: Job;
  mode: "set" | "extend";
  onClose: () => void;
  onSuccess: (updatedJob: Job) => void;
}

function ExpiryDateModalDialog({ job, mode, onClose, onSuccess }: DialogProps) {
  const [datetimeStr, setDatetimeStr] = useState<string>(() =>
    computeDefaultDatetime(job, mode)
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentExpiryFormatted = job.expires_at
    ? formatKolkataDateTime(job.expires_at)
    : "None configured";

  const proposedDate = datetimeStr ? fromKolkataDatetimeLocal(datetimeStr) : null;
  const isDateValid = Boolean(proposedDate && !isNaN(proposedDate.getTime()));

  // Presets handlers
  const applyPresetDays = (days: number) => {
    setErrorMsg(null);
    const now = new Date();
    let baseDate = now;

    if (mode === "extend" && job.expires_at) {
      const current = new Date(job.expires_at);
      if (current.getTime() > now.getTime()) {
        baseDate = current;
      }
    }

    const target = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
    setDatetimeStr(toKolkataDatetimeLocal(target));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datetimeStr || !proposedDate || isNaN(proposedDate.getTime())) {
      setErrorMsg("Please provide a valid expiry date and time.");
      return;
    }

    if (!checkIsFuture(proposedDate.getTime())) {
      setErrorMsg("New expiry date must be strictly in the future.");
      return;
    }

    if (mode === "extend" && job.expires_at) {
      const currentExpiryMs = new Date(job.expires_at).getTime();
      if (proposedDate.getTime() <= currentExpiryMs) {
        setErrorMsg("Extended expiry must be strictly later than current expiry date.");
        return;
      }
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const isoString = proposedDate.toISOString();
      let updated: Job;

      if (mode === "set") {
        updated = await setJobExpiry(job.id, isoString);
      } else {
        updated = await extendJobExpiry(job.id, isoString);
      }

      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : "Failed to update expiry");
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
        aria-labelledby="expiry-modal-title"
        className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-sand p-6 text-charcoal font-sans"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-sand pb-4">
          <div>
            <h2
              id="expiry-modal-title"
              className="font-serif text-xl sm:text-2xl font-semibold text-forest"
            >
              {mode === "set" ? "Set Listing Expiry" : "Extend Listing Expiry"}
            </h2>
            <p className="text-xs text-charcoal-muted mt-1">
              {mode === "set"
                ? "Configure a future expiry date and time in Asia/Kolkata."
                : "Extend the listing lifecycle strictly beyond the current expiry."}
            </p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Job Overview */}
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
              <span className="font-semibold text-charcoal-muted">Current Expiry:</span>
              <span className="font-semibold text-charcoal">{currentExpiryFormatted}</span>
            </div>
          </div>

          {/* Quick Presets */}
          <div>
            <span className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wider mb-1.5">
              Quick Extension Presets (Asia/Kolkata):
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[7, 14, 30, 60].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => applyPresetDays(days)}
                  disabled={loading}
                  className="px-2.5 py-1.5 text-xs font-medium rounded border border-sand bg-[#F7F5EF] hover:bg-[#DCE6DA] hover:text-forest transition-colors text-charcoal text-center disabled:opacity-50"
                >
                  +{days} Days
                </button>
              ))}
            </div>
          </div>

          {/* Date & Time Picker */}
          <div>
            <label
              htmlFor="expiry-datetime-input"
              className="block text-xs font-semibold text-charcoal mb-1"
            >
              Proposed New Expiry Date &amp; Time (IST):
            </label>
            <div className="relative">
              <input
                id="expiry-datetime-input"
                type="datetime-local"
                value={datetimeStr}
                onChange={(e) => {
                  setErrorMsg(null);
                  setDatetimeStr(e.target.value);
                }}
                disabled={loading}
                className="w-full rounded-md border border-sand px-3 py-2 text-sm bg-white text-charcoal focus:outline-none focus:ring-2 focus:ring-forest focus:border-forest disabled:bg-sand/30"
                required
              />
            </div>
            <span className="text-[11px] text-charcoal-muted mt-1 block">
              Time is interpreted in India Standard Time (Asia/Kolkata, UTC+05:30).
            </span>
          </div>

          {/* Preview of proposed expiry */}
          {isDateValid && proposedDate && (
            <div className="rounded-md bg-[#DCE6DA]/40 p-3 border border-[#DCE6DA] text-xs text-[#1A382B] flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#243D32] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Proposed Listing Expiry:</span>
                <span>{formatKolkataDateTime(proposedDate.toISOString())}</span>
              </div>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="rounded-md bg-[#F5E0DC] p-3 text-xs text-[#733514] border border-[#733514]/20 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Explicit Confirmation Note */}
          <div className="text-[11px] text-charcoal-muted leading-relaxed">
            {mode === "set"
              ? "Saving will set this job's listing expiry date in Supabase without modifying publication status, verification status, or application deadlines."
              : "Saving will extend this job's listing expiry date strictly beyond its current expiry timestamp."}
          </div>

          {/* Actions */}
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
              type="submit"
              disabled={loading || !datetimeStr}
              className="px-4 py-2 text-xs font-semibold text-white bg-forest hover:bg-forest-dark transition-colors rounded-md disabled:bg-charcoal-muted/50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {loading
                  ? mode === "set"
                    ? "Setting Expiry…"
                    : "Extending Expiry…"
                  : mode === "set"
                  ? "Confirm Set Expiry"
                  : "Confirm Extend Expiry"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const ExpiryDateModal: React.FC<ExpiryDateModalProps> = ({
  job,
  mode,
  isOpen,
  onClose,
  onSuccess,
}) => {
  if (!isOpen || !job) return null;

  return (
    <ExpiryDateModalDialog
      key={`${job.id}-${mode}`}
      job={job}
      mode={mode}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

export default ExpiryDateModal;
