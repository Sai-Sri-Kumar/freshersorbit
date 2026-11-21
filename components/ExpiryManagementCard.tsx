import React from "react";
import { Eye, Clock, Calendar, MapPin, Briefcase, AlertTriangle, CheckCircle, CalendarX, Archive } from "lucide-react";
import { Job } from "@/lib/types/job";
import {
  formatKolkataDate,
  formatKolkataDateTime,
  getExpiryRemainingInfo,
  isActiveJob,
} from "@/lib/helpers/date";

interface ExpiryManagementCardProps {
  job: Job;
  onViewDetails: (job: Job) => void;
  onSetExpiry: (job: Job) => void;
  onExtendExpiry: (job: Job) => void;
  onCloseJob: (job: Job) => void;
}

export const ExpiryManagementCard: React.FC<ExpiryManagementCardProps> = ({
  job,
  onViewDetails,
  onSetExpiry,
  onExtendExpiry,
  onCloseJob,
}) => {
  // Determine primary expiry visual status
  const isClosed = job.publication_status === "closed";
  const remainingInfo = getExpiryRemainingInfo(job.expires_at, job);
  const isExpired = remainingInfo.state === "expired";
  const isSoon = remainingInfo.state === "expiring_soon";
  const isActive = isActiveJob(job);
  const isNoExpiry = remainingInfo.state === "no_expiry";

  const expiryState = isClosed
    ? "closed"
    : isExpired
    ? "expired"
    : isSoon
    ? "expiring_soon"
    : isNoExpiry
    ? "no_expiry"
    : isActive
    ? "active"
    : "standard";

  // Status visual accents
  const borderAccentClass = (() => {
    switch (expiryState) {
      case "closed":
        return "border-l-4 border-l-charcoal border-t border-r border-b border-[#E9E4D9]";
      case "expiring_soon":
        return "border-l-4 border-l-[#B66A45] border-t border-r border-b border-[#E9E4D9]";
      case "expired":
        return "border-l-4 border-l-[#733514] border-t border-r border-b border-[#E9E4D9]";
      case "active":
        return "border-l-4 border-l-[#243D32] border-t border-r border-b border-[#E9E4D9]";
      case "no_expiry":
        return "border-l-4 border-l-[#6D746D] border-t border-r border-b border-[#E9E4D9]";
      default:
        return "border border-[#E9E4D9]";
    }
  })();

  const expiryBadge = (() => {
    switch (expiryState) {
      case "closed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded bg-charcoal text-white">
            <Archive className="h-3.5 w-3.5" />
            Closed &bull; Hidden from Public
          </span>
        );
      case "expiring_soon":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded bg-[#F8EDE7] text-[#B66A45] border border-[#B66A45]/30">
            <Clock className="h-3.5 w-3.5" />
            Expiring Soon &bull; {remainingInfo.text}
          </span>
        );
      case "expired":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded bg-[#F5E0DC] text-[#733514] border border-[#733514]/20">
            <CalendarX className="h-3.5 w-3.5" />
            Expired &bull; {remainingInfo.text}
          </span>
        );
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded bg-[#DCE6DA] text-[#1A382B]">
            <CheckCircle className="h-3.5 w-3.5 text-[#243D32]" />
            Active &bull; {remainingInfo.text}
          </span>
        );
      case "no_expiry":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded bg-[#E9E4D9] text-[#343A35]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#6D746D]" />
            No Expiry Set
          </span>
        );
    }
  })();

  // Badges for verification & publication
  const verificationBadgeClass = (() => {
    switch (job.verification_status) {
      case "verified":
        return "bg-forest text-white";
      case "unverified":
        return "bg-white text-charcoal border border-charcoal-muted/50";
      case "needs_recheck":
        return "bg-[#DCE6DA] text-forest";
      case "rejected":
        return "bg-[#F5E0DC] text-[#733514]";
      default:
        return "bg-sand text-charcoal";
    }
  })();

  const publicationBadgeClass = (() => {
    switch (job.publication_status) {
      case "published":
        return "bg-forest/10 text-forest font-medium border border-forest/20";
      case "draft":
        return "bg-[#DCE6DA] text-forest";
      case "closed":
        return "bg-charcoal text-white";
      case "expired":
        return "bg-[#F5E0DC] text-[#733514]";
      default:
        return "bg-sand text-charcoal";
    }
  })();

  return (
    <article
      className={`rounded-lg bg-white p-5 sm:p-6 shadow-subtle hover:shadow-card transition-shadow ${borderAccentClass}`}
    >
      {/* Top row: Status tags & Expiry urgency */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-sand/60">
        <div className="flex flex-wrap items-center gap-2">
          {expiryBadge}
          <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded capitalize ${verificationBadgeClass}`}
          >
            {job.verification_status.replace("_", " ")}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded capitalize ${publicationBadgeClass}`}
          >
            {job.publication_status}
          </span>
        </div>

        {/* Remaining countdown summary */}
        <div className="text-xs font-sans text-charcoal-muted">
          Created: {formatKolkataDate(job.created_at)}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mt-4 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="space-y-1.5 flex-1 min-w-0">
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-forest leading-snug tracking-tight">
            {job.title}
          </h2>
          <p className="text-sm font-medium text-charcoal">
            {job.company_name}
          </p>

          {/* Location and Employment Type */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-charcoal-muted pt-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-charcoal-muted" />
              {job.location || "Location not specified"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5 text-charcoal-muted" />
              {job.employment_type || "Full-time"}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex-shrink-0 self-start md:self-center flex flex-wrap items-center gap-2">
          {job.expires_at ? (
            <>
              <button
                type="button"
                onClick={() => onExtendExpiry(job)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B66A45] hover:bg-[#9B5532] rounded-md transition-colors shadow-xs"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Extend Expiry</span>
              </button>
              <button
                type="button"
                onClick={() => onSetExpiry(job)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-charcoal hover:text-forest bg-white hover:bg-sand/40 border border-sand rounded-md transition-colors"
                title="Change expiry timestamp"
              >
                <span>Set Expiry</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onSetExpiry(job)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-forest hover:bg-forest-dark rounded-md transition-colors shadow-xs"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Set Expiry</span>
            </button>
          )}

          {!isClosed ? (
            <button
              type="button"
              onClick={() => onCloseJob(job)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#733514] bg-[#F5E0DC]/60 hover:bg-[#F5E0DC] border border-[#733514]/20 rounded-md transition-colors"
              title="Close this job listing"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Close Job</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-charcoal-muted bg-sand/30 border border-sand rounded-md cursor-not-allowed">
              <Archive className="h-3.5 w-3.5" />
              <span>Closed</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => onViewDetails(job)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-forest bg-[#F7F5EF] hover:bg-[#DCE6DA] border border-sand rounded-md transition-colors"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Details</span>
          </button>
        </div>
      </div>

      {/* Key Timeline Information: Application Deadline vs Listing Expiry */}
      <div className="mt-4 pt-3.5 border-t border-sand/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#FDFBF7] p-3 rounded-md border border-sand/40">
        <div>
          <span className="text-charcoal-muted block font-medium">Application Deadline:</span>
          <span className="font-medium text-charcoal inline-flex items-center gap-1.5 mt-0.5">
            <Calendar className="h-3.5 w-3.5 text-charcoal-muted" />
            {formatKolkataDate(job.deadline)}
          </span>
        </div>

        <div>
          <span className="text-charcoal-muted block font-medium">Listing Expiry Date:</span>
          <span className="font-medium text-charcoal inline-flex items-center gap-1.5 mt-0.5">
            <Clock className="h-3.5 w-3.5 text-charcoal-muted" />
            {job.expires_at ? formatKolkataDateTime(job.expires_at) : "None configured"}
          </span>
        </div>
      </div>
    </article>
  );
};

export default ExpiryManagementCard;

