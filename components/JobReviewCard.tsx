import React from "react";
import { Eye } from "lucide-react";

export interface JobReviewData {
  id: string; // UUID identifier
  jobTitle: string;
  companyName: string;
  location: string;
  employmentType: string;
  verificationStatus: "Unverified" | "Verified" | "Needs Recheck" | "Rejected";
  publicationStatus: "Draft" | "Published" | "Closed" | "Expired";
  applicationDeadline: string; // formatted date string
  expiryDate?: string;
  reason?: string;
  recommendedAction?: string;
  // optional additional fields for drawer
  sourceUrl?: string;
  applicationUrl?: string;
  eligibility?: string;
  skills?: string[];
  salary?: string;
  lastVerifiedDate?: string;
}


// Badge class helpers
const verificationBadgeClass = (status: JobReviewData["verificationStatus"]) => {
  switch (status) {
    case "Verified":
      return "bg-forest text-white";
    case "Unverified":
      return "bg-ivory text-charcoal border border-charcoal-muted";
    case "Needs Recheck":
      return "bg-sage text-forest";
    case "Rejected":
      return "bg-terracotta-100 text-terracotta-800";
    default:
      return "bg-ivory text-charcoal";
  }
};

const publicationBadgeClass = (status: JobReviewData["publicationStatus"]) => {
  switch (status) {
    case "Published":
      return "bg-ivory text-charcoal";
    case "Draft":
      return "bg-sage text-forest";
    case "Closed":
      return "bg-charcoal text-white";
    case "Expired":
      return "bg-terracotta-100 text-terracotta-800";
    default:
      return "bg-ivory text-charcoal";
  }
};

export interface JobReviewCardProps extends JobReviewData {
  onViewDetails: () => void;
}

export const JobReviewCard: React.FC<JobReviewCardProps> = ({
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
  onViewDetails,
}) => {
  const verificationBadge = (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${verificationBadgeClass(verificationStatus)}`}>
      {verificationStatus}
    </span>
  );

  const publicationBadge = (
    <span className={`ml-2 inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${publicationBadgeClass(publicationStatus)}`}>
      {publicationStatus}
    </span>
  );

  return (
    <div className="border border-charcoal-muted rounded-md bg-white p-5 space-y-4">
      {/* Top status row */}
      <div className="flex items-center space-x-2">
        {verificationBadge}
        {publicationBadge}
      </div>

      {/* Job information */}
      <div>
        <h3 className="font-serif text-2xl font-semibold text-forest">{jobTitle}</h3>
        <p className="text-sm text-charcoal-muted mt-1">{companyName}</p>
        <div className="mt-2 flex flex-wrap text-xs text-charcoal space-x-4">
          <span>{location}</span>
          <span>{employmentType}</span>
          <span>Deadline: {applicationDeadline}</span>
          {expiryDate && <span>Expiry: {expiryDate}</span>}
        </div>
      </div>

      {/* Attention information */}
      <div className="border-t border-charcoal-muted pt-3">
        <p className="text-sm font-medium text-charcoal">Why this job needs attention:</p>
        <p className="text-sm text-charcoal-muted mt-1">{reason}</p>
        <p className="text-sm font-medium text-forest mt-2">Recommended action:</p>
        <p className="text-sm text-charcoal-muted mt-1">{recommendedAction}</p>
      </div>

      {/* Footer */}
      <div className="border-t border-charcoal-muted pt-3 flex justify-end">
        <button className="inline-flex items-center gap-1 text-sm text-forest hover:underline" onClick={onViewDetails}>
          <Eye className="h-4 w-4" />
          View Details
        </button>
      </div>
    </div>
  );
};

export default JobReviewCard;
