/**
 * lib/job-schema.ts
 *
 * Types, validation, normalization, and slug generation for FreshersOrbit Job records.
 * Supports both manual form input and raw JSON import.
 */

import { isValidCalendarDate } from "@/lib/helpers/date";

export const VALID_EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "internship",
  "contract",
  "graduate_trainee",
] as const;

export type EmploymentType = (typeof VALID_EMPLOYMENT_TYPES)[number];

export const VALID_PUBLICATION_STATUSES = [
  "draft",
  "published",
  "closed",
  "expired",
] as const;

export type PublicationStatus = (typeof VALID_PUBLICATION_STATUSES)[number];

export const VALID_VERIFICATION_STATUSES = [
  "unverified",
  "verified",
  "needs_recheck",
  "rejected",
] as const;

export type VerificationStatus = (typeof VALID_VERIFICATION_STATUSES)[number];

export interface JobRecord {
  id: string;
  role_family_id: string | null;
  slug: string;
  title: string;
  company_name: string;
  role_description: string | null;
  key_responsibilities: string | null;
  additional_qualifications: string | null;
  location: string | null;
  employment_type: EmploymentType;
  eligibility: string | null;
  experience_required: string | null;
  target_batches: number[] | null;
  active_backlogs_allowed: boolean | null;
  academic_cutoff: string | null;
  skills: string[];
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_disclosed: boolean;
  date_posted: string | null;
  deadline: string | null;
  source_url: string | null;
  application_url: string | null;
  publication_status: PublicationStatus;
  verification_status: VerificationStatus;
  verified_at: string | null;
  published_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobFormData {
  title: string;
  company_name: string;
  slug?: string;
  role_family_id?: string | null;
  role_description: string;
  key_responsibilities: string;
  additional_qualifications: string;
  location: string;
  employment_type: EmploymentType;
  eligibility: string;
  experience_required: string;
  target_batches: number[];
  active_backlogs_allowed: boolean | null;
  academic_cutoff: string;
  skills: string[];
  salary_disclosed: boolean;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  date_posted: string;
  deadline: string;
  expires_at: string;
  source_url: string;
  application_url: string;
  publication_status: PublicationStatus;
  verification_status: VerificationStatus;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  warnings: string[];
  data: JobFormData;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Generate a clean URL-friendly slug from title and company name.
 */
export function generateSlug(title: string, company: string): string {
  const base = `${company} ${title}`
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || "job-listing";
}

/**
 * Normalize and validate job input data from manual form or raw JSON.
 */
export function validateJobData(raw: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      isValid: false,
      errors: { _general: "Job data must be a valid JSON object." },
      warnings: [],
      data: getInitialJobFormData(),
    };
  }

  const obj = raw as Record<string, unknown>;

  // Optional Role Family relationship. Empty form values normalize to NULL;
  // absent and explicit NULL values remain compatible with older imports.
  let rawRoleFamilyId: string | null = null;
  if (obj.role_family_id !== undefined && obj.role_family_id !== null && obj.role_family_id !== "") {
    if (typeof obj.role_family_id !== "string" || !UUID_PATTERN.test(obj.role_family_id.trim())) {
      errors.role_family_id = "Role Family must be a valid UUID or left unassigned.";
    } else {
      rawRoleFamilyId = obj.role_family_id.trim();
    }
  }

  // 1. Title
  const rawTitle = typeof obj.title === "string" ? obj.title.trim() : "";
  if (!rawTitle) {
    errors.title = "Job title is required.";
  }

  // 2. Company Name (accept either company_name or company)
  const rawCompany =
    typeof obj.company_name === "string"
      ? obj.company_name.trim()
      : typeof obj.company === "string"
      ? (obj.company as string).trim()
      : "";
  if (!rawCompany) {
    errors.company_name = "Company name is required.";
  }

  // 3. Structured role details
  const rawRoleDescription =
    typeof obj.role_description === "string" ? obj.role_description.trim() : "";
  const rawKeyResponsibilities =
    typeof obj.key_responsibilities === "string" ? obj.key_responsibilities : "";
  const rawAdditionalQualifications =
    typeof obj.additional_qualifications === "string" ? obj.additional_qualifications : "";
  if (!rawRoleDescription.trim() && !rawKeyResponsibilities.trim()) {
    warnings.push("Role description and key responsibilities are empty.");
  }

  // 4. Location
  const rawLocation =
    typeof obj.location === "string" ? obj.location.trim() : "";

  // 5. Employment Type
  let rawEmpType = String(obj.employment_type || obj.employmentType || "full_time")
    .toLowerCase()
    .replace(/[-\s]/g, "_");

  if (!VALID_EMPLOYMENT_TYPES.includes(rawEmpType as EmploymentType)) {
    warnings.push(
      `Employment type "${rawEmpType}" not standard; defaulting to "full_time".`
    );
    rawEmpType = "full_time";
  }

  // 6. Eligibility
  const rawEligibility =
    typeof obj.eligibility === "string" ? obj.eligibility.trim() : "";

  // Dedicated optional eligibility columns. Keep employer-provided fields separate
  // from the general eligibility and additional qualifications text.
  let rawExperienceRequired = "";
  if (obj.experience_required !== undefined && obj.experience_required !== null && obj.experience_required !== "") {
    if (typeof obj.experience_required !== "string") {
      errors.experience_required = "Experience requirement must be text or left unspecified.";
    } else {
      rawExperienceRequired = obj.experience_required.trim();
    }
  }

  let rawTargetBatches: number[] = [];
  if (obj.target_batches !== undefined && obj.target_batches !== null) {
    if (!Array.isArray(obj.target_batches)) {
      errors.target_batches = "Target batches must be an array of graduation years or left unspecified.";
    } else if (!obj.target_batches.every((batch) => typeof batch === "number" && Number.isInteger(batch))) {
      errors.target_batches = "Each target batch must be an integer graduation year.";
    } else {
      rawTargetBatches = [...obj.target_batches] as number[];
    }
  }

  let rawActiveBacklogsAllowed: boolean | null = null;
  if (obj.active_backlogs_allowed !== undefined && obj.active_backlogs_allowed !== null) {
    if (typeof obj.active_backlogs_allowed !== "boolean") {
      errors.active_backlogs_allowed = "Active backlog eligibility must be true, false, or unspecified.";
    } else {
      rawActiveBacklogsAllowed = obj.active_backlogs_allowed;
    }
  }

  let rawAcademicCutoff = "";
  if (obj.academic_cutoff !== undefined && obj.academic_cutoff !== null && obj.academic_cutoff !== "") {
    if (typeof obj.academic_cutoff !== "string") {
      errors.academic_cutoff = "Academic cutoff must be text or left unspecified.";
    } else {
      rawAcademicCutoff = obj.academic_cutoff.trim();
    }
  }

  // 7. Skills array
  let rawSkills: string[] = [];
  if (Array.isArray(obj.skills)) {
    rawSkills = obj.skills
      .map((s) => String(s).trim())
      .filter((s) => s.length > 0);
  } else if (typeof obj.skills === "string") {
    rawSkills = obj.skills
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  // 8. Compensation
  const salaryDisclosed =
    Boolean(obj.salary_disclosed) ||
    obj.compensationLabel === "Salary" ||
    (typeof obj.salary_min === "number" && obj.salary_min > 0);

  let salaryMin: number | null = null;
  let salaryMax: number | null = null;
  const salaryCurrency = String(obj.salary_currency || "INR").toUpperCase();

  if (obj.salary_min !== undefined && obj.salary_min !== null && obj.salary_min !== "") {
    const minVal = Number(obj.salary_min);
    if (!isNaN(minVal) && minVal >= 0) {
      salaryMin = minVal;
    } else {
      errors.salary_min = "Minimum salary must be a positive number.";
    }
  }

  if (obj.salary_max !== undefined && obj.salary_max !== null && obj.salary_max !== "") {
    const maxVal = Number(obj.salary_max);
    if (!isNaN(maxVal) && maxVal >= 0) {
      salaryMax = maxVal;
    } else {
      errors.salary_max = "Maximum salary must be a positive number.";
    }
  }

  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    errors.salary_max = "Maximum salary cannot be less than minimum salary.";
  }

  // 9. Original employer posting date (optional; never infer from record timestamps)
  let rawDatePosted = "";
  if (obj.date_posted !== undefined && obj.date_posted !== null && obj.date_posted !== "") {
    if (typeof obj.date_posted !== "string") {
      errors.date_posted = "Original posting date must use YYYY-MM-DD format.";
    } else {
      rawDatePosted = obj.date_posted.trim();
      if (rawDatePosted && !isValidCalendarDate(rawDatePosted)) {
        errors.date_posted = "Original posting date must be a valid calendar date in YYYY-MM-DD format.";
        rawDatePosted = "";
      }
    }
  }

  // 10. Dates (deadline & expires_at)
  let rawDeadline = "";
  if (obj.deadline) {
    const dStr = String(obj.deadline).trim();
    if (dStr) {
      const parsed = new Date(dStr);
      if (isNaN(parsed.getTime())) {
        errors.deadline = "Invalid deadline date format.";
      } else {
        rawDeadline = dStr.slice(0, 10);
      }
    }
  }

  let rawExpiresAt = "";
  if (obj.expires_at) {
    const expStr = String(obj.expires_at).trim();
    if (expStr) {
      const parsed = new Date(expStr);
      if (isNaN(parsed.getTime())) {
        warnings.push("Invalid expiry date; omitted.");
      } else {
        rawExpiresAt = parsed.toISOString();
      }
    }
  }

  // 11. URLs
  const rawSourceUrl =
    typeof obj.source_url === "string"
      ? obj.source_url.trim()
      : typeof obj.source === "string"
      ? (obj.source as string).trim()
      : "";

  const rawAppUrl =
    typeof obj.application_url === "string"
      ? obj.application_url.trim()
      : typeof obj.officialApplicationUrl === "string"
      ? (obj.officialApplicationUrl as string).trim()
      : "";

  if (rawAppUrl) {
    try {
      if (!/^https?:\/\/[^/?#]+/i.test(rawAppUrl)) {
        throw new Error("Application URL must be an absolute web URL.");
      }
      const applicationUrl = new URL(rawAppUrl);
      if (
        (applicationUrl.protocol !== "http:" && applicationUrl.protocol !== "https:") ||
        !applicationUrl.hostname
      ) {
        throw new Error("Unsupported application URL protocol.");
      }
    } catch {
      errors.application_url = "Application URL must be a valid URL (e.g. https://...)";
    }
  }

  if (rawSourceUrl) {
    try {
      new URL(rawSourceUrl);
    } catch {
      warnings.push("Source URL is not a standard format.");
    }
  }

  // 12. Publication Status (default to "draft" for safety)
  let rawPubStatus = String(obj.publication_status || "draft").toLowerCase();
  if (!VALID_PUBLICATION_STATUSES.includes(rawPubStatus as PublicationStatus)) {
    warnings.push(`Status "${rawPubStatus}" not standard; defaulting to "draft".`);
    rawPubStatus = "draft";
  }

  // 13. Verification Status (default to "unverified" for safety)
  let rawVerifStatus = String(obj.verification_status || "unverified").toLowerCase();
  if (!VALID_VERIFICATION_STATUSES.includes(rawVerifStatus as VerificationStatus)) {
    warnings.push(`Verification "${rawVerifStatus}" not standard; defaulting to "unverified".`);
    rawVerifStatus = "unverified";
  }

  // Slug if present
  const rawSlug =
    typeof obj.slug === "string" && obj.slug.trim()
      ? obj.slug.trim()
      : generateSlug(rawTitle, rawCompany);

  const data: JobFormData = {
    title: rawTitle,
    company_name: rawCompany,
    slug: rawSlug,
    role_family_id: rawRoleFamilyId,
    role_description: rawRoleDescription,
    key_responsibilities: rawKeyResponsibilities,
    additional_qualifications: rawAdditionalQualifications,
    location: rawLocation,
    employment_type: rawEmpType as EmploymentType,
    eligibility: rawEligibility,
    experience_required: rawExperienceRequired,
    target_batches: rawTargetBatches,
    active_backlogs_allowed: rawActiveBacklogsAllowed,
    academic_cutoff: rawAcademicCutoff,
    skills: rawSkills,
    salary_disclosed: salaryDisclosed,
    salary_min: salaryMin,
    salary_max: salaryMax,
    salary_currency: salaryCurrency,
    date_posted: rawDatePosted,
    deadline: rawDeadline,
    expires_at: rawExpiresAt,
    source_url: rawSourceUrl,
    application_url: rawAppUrl,
    publication_status: rawPubStatus as PublicationStatus,
    verification_status: rawVerifStatus as VerificationStatus,
  };

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings,
    data,
  };
}

export function getInitialJobFormData(): JobFormData {
  return {
    title: "",
    company_name: "",
    slug: "",
    role_family_id: null,
    role_description: "",
    key_responsibilities: "",
    additional_qualifications: "",
    location: "",
    employment_type: "full_time",
    eligibility: "",
    experience_required: "",
    target_batches: [],
    active_backlogs_allowed: null,
    academic_cutoff: "",
    skills: [],
    salary_disclosed: false,
    salary_min: null,
    salary_max: null,
    salary_currency: "INR",
    date_posted: "",
    deadline: "",
    expires_at: "",
    source_url: "",
    application_url: "",
    publication_status: "draft",
    verification_status: "unverified",
  };
}
