"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  JobRecord,
  JobFormData,
  VALID_EMPLOYMENT_TYPES,
  VALID_PUBLICATION_STATUSES,
  VALID_VERIFICATION_STATUSES,
  validateJobData,
  generateSlug,
  getInitialJobFormData,
} from "@/lib/job-schema";
import { formatEmploymentType } from "@/components/admin-jobs-manager";
import { isDeadlinePassed, isExpiryPassed, isJobPublishEligible } from "@/lib/helpers/date";
import { getPublicationLifecycleUpdate, requiresExplicitExpiry } from "@/lib/job-publication";
import {
  BulkImportSummary,
  ParsedImportEntry,
  parseJobImportJson,
  runBulkJobImport,
  runWithImportLock,
  validateRoleFamilyAssignment,
  validateRoleFamilyImportEntries,
} from "@/lib/admin-job-import";
import type { RoleFamily } from "@/lib/role-families";

interface AdminJobFormProps {
  mode: "create" | "edit";
  initialJob?: JobRecord | null;
  roleFamilies?: RoleFamily[];
  roleFamiliesError?: string | null;
}

function formatJobSaveError(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const value = error as { code?: unknown; message?: unknown; constraint?: unknown };
    const message = typeof value.message === "string" ? value.message : "";
    const constraint = typeof value.constraint === "string" ? value.constraint : "";
    if (value.code === "23514" && /role famil/i.test(message)) {
      return "New Role Family assignments must use an active family. Select an active family or leave the job unassigned.";
    }
    if (value.code === "23503" && (/role_family_id/i.test(message) || /role_family_id/i.test(constraint))) {
      return "The selected Role Family no longer exists. Select an available family or leave the job unassigned.";
    }
    if (message) return message;
  }
  return error instanceof Error ? error.message : "Failed to save job record.";
}

export function AdminJobForm({ mode, initialJob, roleFamilies = [], roleFamiliesError = null }: AdminJobFormProps) {
  const router = useRouter();
  const currentRoleFamilyId = initialJob?.role_family_id ?? null;
  const selectableRoleFamilies = roleFamilies.filter((family) =>
    family.is_active || (mode === "edit" && family.id === currentRoleFamilyId),
  );
  const roleFamilyLabel = (roleFamilyId: string | null | undefined) => {
    if (!roleFamilyId) return "Unassigned";
    const family = roleFamilies.find((candidate) => candidate.id === roleFamilyId);
    if (!family) return `Unavailable family (${roleFamilyId})`;
    return `${family.name}${family.industry ? ` · ${family.industry}` : ""}${family.is_active ? "" : " · Inactive (existing assignment)"}`;
  };

  // Tab mode for creation: "manual" vs "json"
  const [activeTab, setActiveTab] = useState<"manual" | "json">("manual");

  // Form data state
  const [formData, setFormData] = useState<JobFormData>(() => {
    if (initialJob) {
      return {
        title: initialJob.title || "",
        company_name: initialJob.company_name || "",
        slug: initialJob.slug || "",
        role_family_id: initialJob.role_family_id ?? null,
        role_description: initialJob.role_description || "",
        key_responsibilities: initialJob.key_responsibilities || "",
        additional_qualifications: initialJob.additional_qualifications || "",
        location: initialJob.location || "",
        employment_type: initialJob.employment_type || "full_time",
        eligibility: initialJob.eligibility || "",
        experience_required: initialJob.experience_required ?? "",
        target_batches: initialJob.target_batches ?? [],
        active_backlogs_allowed: initialJob.active_backlogs_allowed ?? null,
        academic_cutoff: initialJob.academic_cutoff ?? "",
        skills: initialJob.skills || [],
        salary_disclosed: Boolean(initialJob.salary_disclosed),
        salary_min: initialJob.salary_min,
        salary_max: initialJob.salary_max,
        salary_currency: initialJob.salary_currency || "INR",
        date_posted: initialJob.date_posted || "",
        deadline: initialJob.deadline ? initialJob.deadline.slice(0, 10) : "",
        expires_at: initialJob.expires_at || "",
        source_url: initialJob.source_url || "",
        application_url: initialJob.application_url || "",
        publication_status: initialJob.publication_status || "draft",
        verification_status: initialJob.verification_status || "unverified",
      };
    }
    return getInitialJobFormData();
  });

  // Structured role details are used by both create and edit flows.
  const [roleDescription, setRoleDescription] = useState(initialJob?.role_description ?? "");
  const [keyResponsibilities, setKeyResponsibilities] = useState(initialJob?.key_responsibilities ?? "");

  // Skills input field temporary state
  const [skillInput, setSkillInput] = useState("");

  // JSON Import States
  const [jsonText, setJsonText] = useState("");
  const [jsonValidationResult, setJsonValidationResult] = useState<ReturnType<
    typeof validateJobData
  > | null>(null);
  const [batchValidation, setBatchValidation] = useState<ParsedImportEntry[] | null>(null);
  const [bulkProgress, setBulkProgress] = useState({ completed: 0, total: 0 });
  const [bulkImportResult, setBulkImportResult] = useState<BulkImportSummary | null>(null);
  const [isBulkImporting, setIsBulkImporting] = useState(false);
  const bulkImportLock = useRef(false);
  const [jsonParseError, setJsonParseError] = useState<string | null>(null);

  // Status & Submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Auto-generate slug if not manually customized
  const handleTitleOrCompanyChange = (
    field: "title" | "company_name",
    value: string
  ) => {
    const updated = { ...formData, [field]: value };
    if (mode === "create") {
      updated.slug = generateSlug(updated.title, updated.company_name);
    }
    setFormData(updated);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Add a skill tag
  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !formData.skills.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        skills: [...prev.skills, trimmed],
      }));
      setSkillInput("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  // Handle JSON Text or File Parse
  const handleValidateJson = (text: string) => {
    setJsonText(text);
    setJsonParseError(null);
    setJsonValidationResult(null);
    setBatchValidation(null);
    setBulkImportResult(null);

    if (!text.trim()) {
      return;
    }

    try {
      const result = parseJobImportJson(text);
      if (!result.ok) {
        setJsonParseError(result.error);
        return;
      }
      if (result.mode === "bulk") {
        setBatchValidation(validateRoleFamilyImportEntries(result.entries, roleFamilies, roleFamiliesError));
        return;
      }

      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const fields = parsed as Record<string, unknown>;
        setRoleDescription(typeof fields.role_description === "string" ? fields.role_description : "");
        setKeyResponsibilities(typeof fields.key_responsibilities === "string" ? fields.key_responsibilities : "");
      }
      const parsedRecord = parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : null;
      const preserveExistingFamily = mode === "edit"
        && parsedRecord !== null
        && !Object.prototype.hasOwnProperty.call(parsedRecord, "role_family_id");
      const baseValidation = result.entries[0].validation;
      const validationForForm = preserveExistingFamily
        ? {
            ...baseValidation,
            data: { ...baseValidation.data, role_family_id: initialJob?.role_family_id ?? null },
          }
        : baseValidation;
      setJsonValidationResult(validateRoleFamilyAssignment(validationForForm, roleFamilies, {
        familiesError: roleFamiliesError,
        allowInactiveId: mode === "edit" ? initialJob?.role_family_id ?? null : null,
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid JSON syntax";
      setJsonParseError(message);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        handleValidateJson(content);
      }
    };
    reader.onerror = () => {
      setJsonParseError("Failed to read local file.");
    };
    reader.readAsText(file);
  };

  const handleApplyJsonToForm = () => {
    if (jsonValidationResult?.isValid) {
      const importedRecord = JSON.parse(jsonText) as Record<string, unknown>;
      const importedRoleFamily = Object.prototype.hasOwnProperty.call(importedRecord, "role_family_id");
      setFormData({
        ...jsonValidationResult.data,
        role_family_id: importedRoleFamily
          ? jsonValidationResult.data.role_family_id ?? null
          : formData.role_family_id ?? null,
        date_posted: jsonValidationResult.data.date_posted
          || (mode === "edit" ? formData.date_posted : ""),
        experience_required: Object.prototype.hasOwnProperty.call(importedRecord, "experience_required")
          ? jsonValidationResult.data.experience_required
          : formData.experience_required,
        target_batches: Object.prototype.hasOwnProperty.call(importedRecord, "target_batches")
          ? jsonValidationResult.data.target_batches
          : formData.target_batches,
        active_backlogs_allowed: Object.prototype.hasOwnProperty.call(importedRecord, "active_backlogs_allowed")
          ? jsonValidationResult.data.active_backlogs_allowed
          : formData.active_backlogs_allowed,
        academic_cutoff: Object.prototype.hasOwnProperty.call(importedRecord, "academic_cutoff")
          ? jsonValidationResult.data.academic_cutoff
          : formData.academic_cutoff,
      });
      setActiveTab("manual");
      setSuccessBanner("Loaded imported data into manual form for review.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Submission Handler
  const handleSubmit = async (
    overrideData?: JobFormData,
    options: { bulk?: boolean } = {},
  ): Promise<{ status: "created" | "failed" | "duplicate"; error?: string }> => {
    const bulk = options.bulk === true;
    const dataToSave = overrideData || formData;
    const datePostedToSave = mode === "edit" && overrideData && !overrideData.date_posted
      ? initialJob?.date_posted?.slice(0, 10) ?? ""
      : dataToSave.date_posted;
    const roleDescriptionToSave = overrideData?.role_description ?? roleDescription;
    const keyResponsibilitiesToSave = overrideData?.key_responsibilities ?? keyResponsibilities;
    setErrorBanner(null);
    setSuccessBanner(null);

    // Validate
    const validation = validateRoleFamilyAssignment(validateJobData({
      ...dataToSave,
      role_description: roleDescriptionToSave,
      key_responsibilities: keyResponsibilitiesToSave,
    }), roleFamilies, {
      familiesError: roleFamiliesError,
      allowInactiveId: mode === "edit" ? initialJob?.role_family_id ?? null : null,
    });
    if (!validation.isValid) {
      if (!bulk) {
        setFieldErrors(validation.errors);
        setErrorBanner("Please resolve the required fields marked below.");
      }
      return { status: "failed", error: Object.entries(validation.errors).map(([field, error]) => `${field}: ${error}`).join("; ") };
    }

    setIsSubmitting(true);

    const publicationUpdate = getPublicationLifecycleUpdate(
      {
        publication_status: initialJob?.publication_status ?? null,
        verification_status: initialJob?.verification_status ?? null,
        published_at: initialJob?.published_at ?? null,
        deadline: initialJob?.deadline ?? null,
      },
      {
        publication_status: dataToSave.publication_status,
        verification_status: dataToSave.verification_status,
        deadline: dataToSave.deadline || null,
        expires_at: dataToSave.expires_at || null,
      },
    );
    const resultingPublishedAt = publicationUpdate.published_at ?? initialJob?.published_at ?? null;
    const resultingExpiry = publicationUpdate.expires_at ?? (dataToSave.expires_at || null);
    const becomesPublic = dataToSave.publication_status === "published"
      && dataToSave.verification_status === "verified";
    const publicationTarget = {
      publication_status: dataToSave.publication_status,
      verification_status: dataToSave.verification_status,
      deadline: dataToSave.deadline || null,
      expires_at: resultingExpiry,
    };

    if (requiresExplicitExpiry(publicationTarget, resultingPublishedAt)) {
      setIsSubmitting(false);
      const error = "This listing has no recorded first-publication date. Add an application deadline or admin expiry before saving it without an expiry.";
      if (!bulk) setErrorBanner(error);
      return { status: "failed", error };
    }

    if (becomesPublic && !isJobPublishEligible({
      verification_status: publicationTarget.verification_status,
      deadline: publicationTarget.deadline,
      expires_at: publicationTarget.expires_at,
    })) {
      setIsSubmitting(false);
      const error = isDeadlinePassed(publicationTarget.deadline)
        ? "This employer application deadline has passed. Update the deadline or keep this listing unpublished."
        : isExpiryPassed(publicationTarget.expires_at)
          ? "This listing expiry has passed. Set a future admin expiry before publishing or keeping this listing public."
          : "This listing does not meet the public publication requirements.";
      if (!bulk) setErrorBanner(error);
      return { status: "failed", error };
    }

    try {
      const supabase = createBrowserSupabaseClient();

      // Ensure slug uniqueness
      let finalSlug =
        dataToSave.slug?.trim() ||
        generateSlug(dataToSave.title, dataToSave.company_name);

      if (mode === "create") {
        // Preserve single-import collision behavior; bulk imports report slug duplicates instead.
        const { data: existing, error: duplicateCheckError } = await supabase
          .from("jobs")
          .select("id")
          .eq("slug", finalSlug)
          .maybeSingle();

        if (duplicateCheckError) throw duplicateCheckError;

        if (existing) {
          if (bulk) {
            const error = `A job with slug "${finalSlug}" already exists.`;
            return { status: "duplicate", error };
          }
          finalSlug = `${finalSlug}-${Math.random().toString(36).substring(2, 6)}`;
        }
      }

      const payload = {
        title: dataToSave.title.trim(),
        company_name: dataToSave.company_name.trim(),
        slug: finalSlug,
        role_family_id: validation.data.role_family_id ?? null,
        additional_qualifications: dataToSave.additional_qualifications.trim().length > 0
          ? dataToSave.additional_qualifications
          : null,
        ...(mode === "edit"
          ? {
              role_description: roleDescriptionToSave.length > 0 ? roleDescriptionToSave : null,
              key_responsibilities: keyResponsibilitiesToSave.length > 0 ? keyResponsibilitiesToSave : null,
            }
          : {}),
        ...(mode === "create"
          ? {
              role_description: roleDescriptionToSave.length > 0 ? roleDescriptionToSave : null,
              key_responsibilities: keyResponsibilitiesToSave.length > 0 ? keyResponsibilitiesToSave : null,
            }
          : {}),
        location: dataToSave.location.trim() || null,
        employment_type: dataToSave.employment_type,
        eligibility: dataToSave.eligibility.trim() || null,
        experience_required: validation.data.experience_required.trim() || null,
        target_batches: validation.data.target_batches.length > 0 ? validation.data.target_batches : null,
        active_backlogs_allowed: validation.data.active_backlogs_allowed,
        academic_cutoff: validation.data.academic_cutoff.trim() || null,
        skills: dataToSave.skills,
        salary_disclosed: dataToSave.salary_disclosed,
        salary_min: dataToSave.salary_disclosed ? dataToSave.salary_min : null,
        salary_max: dataToSave.salary_disclosed ? dataToSave.salary_max : null,
        salary_currency: dataToSave.salary_currency || "INR",
        date_posted: datePostedToSave || null,
        deadline: dataToSave.deadline || null,
        expires_at: dataToSave.expires_at || null,
        source_url: dataToSave.source_url.trim() || null,
        application_url: dataToSave.application_url.trim() || null,
        publication_status: dataToSave.publication_status,
        verification_status: dataToSave.verification_status,
        ...(dataToSave.verification_status === "verified"
          ? { verified_at: initialJob?.verified_at || new Date().toISOString() }
          : {}),
        ...publicationUpdate,
      };

      if (mode === "create") {
        const { error } = await supabase
          .from("jobs")
          .insert(payload)
          .select("id, slug")
          .single();

        if (error) {
          throw error;
        }

        if (!bulk) {
          setSuccessBanner("Job listing successfully created!");
          setTimeout(() => {
            router.push(`/admin/jobs`);
            router.refresh();
          }, 1200);
        }
        return { status: "created" };
      } else if (mode === "edit" && initialJob) {
        const { error } = await supabase
          .from("jobs")
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", initialJob.id);

        if (error) {
          throw error;
        }

        setSuccessBanner("Job listing updated successfully!");
        setTimeout(() => {
          router.push(`/admin/jobs`);
          router.refresh();
        }, 1200);
        return { status: "created" };
      }
      return { status: "failed", error: "The job was not saved." };
    } catch (err: unknown) {
      console.error("Save error:", err);
      const msg = formatJobSaveError(err);
      if (!bulk) setErrorBanner(msg);
      return { status: "failed", error: msg };
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkImport = async () => {
    if (bulkImportLock.current || isBulkImporting || mode !== "create" || !batchValidation) return;
    if (batchValidation.some((entry) => !entry.validation.isValid)) return;

    await runWithImportLock(bulkImportLock, async () => {
      setIsBulkImporting(true);
      setErrorBanner(null);
      setSuccessBanner(null);
      setBulkImportResult(null);
      setBulkProgress({ completed: 0, total: batchValidation.length });

      try {
        const summary = await runBulkJobImport(
          batchValidation,
          (job) => handleSubmit(job, { bulk: true }),
          (completed, total) => setBulkProgress({ completed, total }),
        );
        setBulkImportResult(summary);
        setSuccessBanner(`${summary.created} of ${summary.submitted} submitted job${summary.submitted === 1 ? "" : "s"} created.`);
      } finally {
        setIsBulkImporting(false);
      }
    });
  };

  return (
    <div className="flex flex-col w-full max-w-full lg:max-w-[1240px] mx-auto">
      {/* Editorial Page Header: Three Distinct Horizontal Levels */}
      <header className="mb-6">
        {/* Level 1: Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-2">
          <ol className="flex items-center gap-1.5 text-[11px] font-mono tracking-wider uppercase text-charcoal-muted">
            <li>
              <Link href="/admin" className="hover:text-forest transition-colors">
                CMS
              </Link>
            </li>
            <li aria-hidden="true" className="text-sand-dark">/</li>
            <li>
              <Link href="/admin/jobs" className="hover:text-forest transition-colors">
                All Jobs
              </Link>
            </li>
            <li aria-hidden="true" className="text-sand-dark">/</li>
            <li className="text-forest font-semibold">
              {mode === "create" ? "Create Job" : `Edit #${initialJob?.id.slice(0, 8)}`}
            </li>
          </ol>
        </nav>

        {/* Level 2: Main Heading and Actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-sand">
          {/* Left: Heading, Description & Status Indicators */}
          <div className="flex flex-col gap-1.5 min-w-0">
            <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-forest">
              {mode === "create"
                ? "Create Job Listing"
                : `Edit: ${formData.title || "Untitled Job"}`}
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-muted">
              {mode === "create"
                ? "Add a new opportunity to the FreshersOrbit repository."
                : "Update opportunity specifications, verification audit, and lifecycle."}
            </p>

            {/* Status indicators */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  formData.publication_status === "published"
                    ? "bg-forest text-sand-light"
                    : formData.publication_status === "draft"
                    ? "bg-sand-light text-charcoal border border-sand"
                    : "bg-terracotta-soft text-terracotta border border-terracotta/20"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true"></span>
                <span className="capitalize">{formData.publication_status}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  formData.verification_status === "verified"
                    ? "bg-sage/20 text-forest border border-sage/40"
                    : "bg-terracotta-soft text-terracotta border border-terracotta/20"
                }`}
              >
                {formData.verification_status === "verified" ? "✓ Verified" : "⚠ Unverified"}
              </span>

              {mode === "edit" && initialJob?.slug && (
                <Link
                  href={`/jobs/${initialJob.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
                >
                  <span>Preview Public</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </Link>
              )}
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-center">
            <Link
              href="/admin/jobs"
              className="px-4 py-2 rounded text-xs font-medium text-charcoal bg-white border border-sand hover:bg-sand-light transition-colors shadow-subtle"
            >
              Cancel
            </Link>

            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={isSubmitting}
              className="px-5 py-2 rounded text-xs font-semibold text-white bg-forest hover:bg-forest-light transition-colors shadow-subtle disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-1.5 h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : mode === "create" ? (
                "Create Job"
              ) : (
                "Update Job"
              )}
            </button>
          </div>
        </div>

        {/* Level 3: Form Navigation Tabs */}
        <div className="mt-4 flex border-b border-sand overflow-x-auto scrollbar-none" role="tablist" aria-label="Job Creation Modes">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "manual"}
            onClick={() => setActiveTab("manual")}
            className={`pb-2.5 px-4 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "manual"
                ? "border-forest text-forest"
                : "border-transparent text-charcoal-muted hover:text-charcoal hover:border-sand"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <span>Manual Entry</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "json"}
            onClick={() => setActiveTab("json")}
            className={`pb-2.5 px-4 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "json"
                ? "border-forest text-forest"
                : "border-transparent text-charcoal-muted hover:text-charcoal hover:border-sand"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
            </svg>
            <span>JSON Import</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-forest text-sand-light font-mono uppercase font-bold">
              1-Click
            </span>
          </button>
        </div>
      </header>

      {/* Global Banners */}
      {errorBanner && (
        <div className="w-full mb-6 p-4 rounded bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
          <svg className="w-5 h-5 shrink-0 text-red-500 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="flex-1 font-medium">{errorBanner}</div>
        </div>
      )}

      {successBanner && (
        <div className="w-full mb-6 p-4 rounded bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-start gap-2.5">
          <svg className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <div className="flex-1 font-medium">{successBanner}</div>
        </div>
      )}

      {/* TAB 1: JSON IMPORT INTERFACE */}
      {activeTab === "json" && (
        <div className="w-full flex flex-col gap-6">
          <div className="bg-white rounded border border-sand p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 mb-4 border-b border-sand gap-2">
              <div>
                <h2 className="font-serif text-lg font-bold text-forest">
                  Raw JSON Payload &amp; Batch Dispatch
                </h2>
                <p className="text-xs text-charcoal-muted">
                  Paste job JSON directly or upload a .json file. Validated in real-time with instant preview.
                </p>
              </div>

              {/* File upload input */}
              <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium text-forest bg-sand-light border border-sand hover:bg-sand transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                <span>Upload .json File</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>

            {/* Textarea for JSON input */}
            <div className="flex flex-col gap-2">
              <label htmlFor="json-input" className="text-xs font-semibold text-charcoal">
                Job JSON Content:
              </label>
              <textarea
                id="json-input"
                rows={12}
                value={jsonText}
                onChange={(e) => handleValidateJson(e.target.value)}
                placeholder={`{\n  "title": "Graduate Engineer Trainee - Cloud Systems",\n  "company_name": "Cognizant",\n  "location": "Bengaluru, Karnataka",\n  "employment_type": "full_time",\n  "role_description": "Describe the role, its purpose and what the candidate will be doing...",\n  "key_responsibilities": "Monitor cloud systems\\nSupport cloud migrations\\nDocument operational procedures",\n  "eligibility": "B.E/B.Tech",\n  "experience_required": "0-1 years",\n  "target_batches": [2024, 2025, 2026],\n  "active_backlogs_allowed": false,\n  "academic_cutoff": "Minimum 60% throughout academics",\n  "skills": ["AWS", "Linux", "Python"],\n  "salary_disclosed": true,\n  "salary_min": 400000,\n  "salary_max": 500000,\n  "salary_currency": "INR",\n  "application_url": "https://careers.cognizant.com/job/123",\n  "publication_status": "draft",\n  "verification_status": "unverified"\n}`}
                className="w-full font-mono text-xs p-3.5 rounded bg-sand-light/20 border border-sand text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest resize-y"
              />
            </div>

            {/* Validation Feedback */}
            {jsonParseError && (
              <div className="mt-4 p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>JSON Syntax Error: {jsonParseError}</span>
              </div>
            )}

            {jsonValidationResult && (
              <div className="mt-4 flex flex-col gap-3">
                {/* Error items */}
                {!jsonValidationResult.isValid && (
                  <div className="p-3.5 rounded bg-red-50 border border-red-200 text-xs text-red-800">
                    <p className="font-semibold mb-1">Validation Errors (Must be resolved):</p>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {Object.entries(jsonValidationResult.errors).map(([field, err]) => (
                        <li key={field}>
                          <span className="font-mono font-medium">{field}</span>: {err}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Warnings */}
                {jsonValidationResult.warnings.length > 0 && (
                  <div className="p-3.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    <p className="font-semibold mb-1">Warnings / Defaults Applied:</p>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {jsonValidationResult.warnings.map((warn, i) => (
                        <li key={i}>{warn}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Valid and Ready actions */}
                {jsonValidationResult.isValid && (
                  <div className="p-4 rounded bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-emerald-900">
                      <svg className="w-5 h-5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <div>
                        <p className="font-bold">Schema validation successful!</p>
                        <p className="text-emerald-700">
                          Ready to create or load into manual editor.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleApplyJsonToForm}
                        className="px-3 py-1.5 rounded text-xs font-medium text-forest bg-white border border-sand hover:bg-sand-light transition-colors"
                      >
                        Load into Manual Form
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSubmit(jsonValidationResult.data)}
                        disabled={isSubmitting}
                        className="px-4 py-1.5 rounded text-xs font-semibold text-white bg-forest hover:bg-forest-light transition-colors shadow-sm disabled:opacity-50"
                      >
                        {isSubmitting ? "Creating Job..." : "1-Click Import & Create Job"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {batchValidation && (
              <section className="mt-4 rounded border border-sand bg-white p-4" aria-live="polite">
                <h3 className="font-serif text-base font-bold text-forest">Bulk import preview</h3>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Detected {batchValidation.length} job{batchValidation.length === 1 ? "" : "s"}. {batchValidation.filter((entry) => entry.validation.isValid).length} valid; {batchValidation.filter((entry) => !entry.validation.isValid).length} with validation errors.
                </p>
                {mode !== "create" && (
                  <p className="mt-3 rounded bg-amber-50 p-3 text-xs text-amber-800">
                    Bulk import is available only when creating jobs. Single-object JSON editing remains available.
                  </p>
                )}
                <ol className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
                  {batchValidation.map((entry) => (
                    <li key={entry.index} className="rounded border border-sand p-3">
                      <p className="font-semibold text-charcoal">
                        Job {entry.index}: {entry.validation.data.title || "Untitled job"}
                        {entry.validation.isValid ? " — valid" : " — invalid"}
                      </p>
                      <p className="mt-1 text-charcoal-muted">
                        Role Family: {roleFamilyLabel(entry.validation.data.role_family_id)}
                      </p>
                      {!entry.validation.isValid && (
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-red-700">
                          {Object.entries(entry.validation.errors).map(([field, error]) => (
                            <li key={field}><span className="font-mono">{field}</span>: {error}</li>
                          ))}
                        </ul>
                      )}
                      {entry.validation.warnings.length > 0 && (
                        <p className="mt-1 text-amber-800">Warnings: {entry.validation.warnings.join(" ")}</p>
                      )}
                    </li>
                  ))}
                </ol>
                {isBulkImporting && (
                  <p className="mt-3 text-xs font-medium text-forest" role="status">
                    Creating jobs: {bulkProgress.completed} of {bulkProgress.total} processed…
                  </p>
                )}
                {bulkImportResult && (
                  <div className="mt-4 rounded border border-sand bg-sand-light/30 p-3 text-xs" role="status">
                    <p className="font-semibold text-charcoal">Import complete</p>
                    <p className="mt-1 text-charcoal-muted">
                      Total submitted: {bulkImportResult.submitted} · Successfully created: {bulkImportResult.created} · Failed: {bulkImportResult.failed} · Skipped/duplicate: {bulkImportResult.skipped}
                    </p>
                    {(bulkImportResult.failed > 0 || bulkImportResult.skipped > 0) && (
                      <ul className="mt-2 space-y-1 text-red-700">
                        {bulkImportResult.outcomes.filter((outcome) => outcome.status !== "created").map((outcome) => (
                          <li key={outcome.index}>
                            Job {outcome.index} ({outcome.status}): {outcome.error || "No additional details."}
                            {!batchValidation[outcome.index - 1]?.validation.isValid && (
                              <ul className="ml-4 list-disc">
                                {Object.entries(batchValidation[outcome.index - 1].validation.errors).map(([field, error]) => (
                                  <li key={field}><span className="font-mono">{field}</span>: {error}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleBulkImport}
                  disabled={mode !== "create" || isBulkImporting || isSubmitting || batchValidation.some((entry) => !entry.validation.isValid)}
                  className="mt-4 rounded bg-forest px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-forest-light disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isBulkImporting
                    ? `Importing ${bulkProgress.completed}/${bulkProgress.total}…`
                    : `Import ${batchValidation.length} Jobs`}
                </button>
              </section>
            )}
          </div>

          {/* Structured Preview Card from JSON */}
          {jsonValidationResult?.data && (
            <div className="bg-white rounded border border-sand p-6 shadow-sm">
              <h3 className="font-serif text-base font-bold text-forest mb-3">
                Live Data Preview
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-charcoal-muted block">Title:</span>
                  <span className="font-semibold text-charcoal">{jsonValidationResult.data.title || "—"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Company:</span>
                  <span className="font-semibold text-charcoal">{jsonValidationResult.data.company_name || "—"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Slug:</span>
                  <span className="font-mono text-charcoal truncate block">{jsonValidationResult.data.slug}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Location:</span>
                  <span className="text-charcoal">{jsonValidationResult.data.location || "Remote / Pan-India"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Role Family:</span>
                  <span className="text-charcoal">{roleFamilyLabel(jsonValidationResult.data.role_family_id)}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Employment Type:</span>
                  <span className="text-charcoal">{formatEmploymentType(jsonValidationResult.data.employment_type)}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Eligibility:</span>
                  <span className="text-charcoal">{jsonValidationResult.data.eligibility || "—"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Experience required:</span>
                  <span className="text-charcoal">{jsonValidationResult.data.experience_required || "Not specified"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Target batches:</span>
                  <span className="text-charcoal">{jsonValidationResult.data.target_batches.length ? jsonValidationResult.data.target_batches.join(", ") : "Not specified"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Active backlogs allowed:</span>
                  <span className="text-charcoal">{jsonValidationResult.data.active_backlogs_allowed === null ? "Not specified" : jsonValidationResult.data.active_backlogs_allowed ? "Yes" : "No"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Academic cutoff:</span>
                  <span className="text-charcoal">{jsonValidationResult.data.academic_cutoff || "Not specified"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Compensation:</span>
                  <span className="text-charcoal">
                    {jsonValidationResult.data.salary_disclosed
                      ? `${jsonValidationResult.data.salary_currency} ${jsonValidationResult.data.salary_min || 0} - ${jsonValidationResult.data.salary_max || 0}`
                      : "Not disclosed"}
                  </span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Application URL:</span>
                  <span className="font-mono text-charcoal truncate block">{jsonValidationResult.data.application_url || "—"}</span>
                </div>
                <div>
                  <span className="text-charcoal-muted block">Default Statuses:</span>
                  <span className="font-semibold text-forest">
                    {jsonValidationResult.data.publication_status} / {jsonValidationResult.data.verification_status}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STRUCTURED MANUAL FORM */}
      {activeTab === "manual" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 pb-16"
        >
          {/* MAIN COLUMN (8 cols): Structured Editorial Inputs */}
          <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
            {/* SECTION 1: Basic Information */}
            <section className="bg-white rounded border border-sand p-6 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-5 border-b border-sand">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded bg-forest text-sand-light flex items-center justify-center text-xs font-bold font-mono">
                    01
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-forest">
                      Basic Information
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Core job role metadata, employer identity, and category
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-charcoal-muted font-bold">
                  Specs
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {/* Title */}
                <div>
                  <label htmlFor="job-title" className="block text-xs font-semibold text-charcoal mb-1">
                    Job Title <span className="text-terracotta">*</span>
                  </label>
                  <input
                    id="job-title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => handleTitleOrCompanyChange("title", e.target.value)}
                    placeholder="e.g. Graduate Trainee Engineer - Cloud Systems"
                    className={`w-full px-3 py-2 rounded bg-white border text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest ${
                      fieldErrors.title ? "border-red-500" : "border-sand"
                    }`}
                  />
                  {fieldErrors.title && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.title}</p>
                  )}
                </div>

                {/* Company Name & Location */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="company-name" className="block text-xs font-semibold text-charcoal mb-1">
                      Company Name <span className="text-terracotta">*</span>
                    </label>
                    <input
                      id="company-name"
                      type="text"
                      required
                      value={formData.company_name}
                      onChange={(e) => handleTitleOrCompanyChange("company_name", e.target.value)}
                      placeholder="e.g. Cognizant"
                      className={`w-full px-3 py-2 rounded bg-white border text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest ${
                        fieldErrors.company_name ? "border-red-500" : "border-sand"
                      }`}
                    />
                    {fieldErrors.company_name && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.company_name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="location" className="block text-xs font-semibold text-charcoal mb-1">
                      Location / Region
                    </label>
                    <input
                      id="location"
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="e.g. Bengaluru, Karnataka (or Remote)"
                      className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest"
                    />
                  </div>
                </div>

                <div className="max-w-2xl">
                  <label htmlFor="job-role-family" className="block text-xs font-semibold text-charcoal mb-1">
                    Role Family (Optional)
                  </label>
                  <select
                    id="job-role-family"
                    value={formData.role_family_id ?? ""}
                    onChange={(event) => {
                      setFormData({ ...formData, role_family_id: event.target.value || null });
                      setFieldErrors((previous) => ({ ...previous, role_family_id: "" }));
                    }}
                    className={`w-full px-3 py-2 rounded bg-white border text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest ${
                      fieldErrors.role_family_id ? "border-red-500" : "border-sand"
                    }`}
                  >
                    <option value="">Unassigned</option>
                    {formData.role_family_id &&
                      !selectableRoleFamilies.some((family) => family.id === formData.role_family_id) && (
                        <option value={formData.role_family_id}>
                          Existing assignment ({formData.role_family_id})
                        </option>
                      )}
                    {selectableRoleFamilies.map((family) => (
                      <option key={family.id} value={family.id}>
                        {family.name}{family.industry ? ` · ${family.industry}` : ""}{!family.is_active ? " · Inactive (existing assignment)" : ""}
                      </option>
                    ))}
                  </select>
                  {roleFamiliesError ? (
                    <p className="mt-1 text-xs text-amber-800" role="status">
                      Role Family options are unavailable. Existing assignments are preserved; new assignments cannot be verified until the registry loads.
                    </p>
                  ) : roleFamilies.length === 0 ? (
                    <p className="mt-1 text-xs text-charcoal-muted">No Role Families are available. Leave this job unassigned if none applies.</p>
                  ) : (
                    <p className="mt-1 text-xs text-charcoal-muted">Only active families are available for new assignments.</p>
                  )}
                  {fieldErrors.role_family_id && (
                    <p className="mt-1 text-xs text-red-600" role="alert">{fieldErrors.role_family_id}</p>
                  )}
                </div>

                {/* Employment Type */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-2">
                    Employment Type <span className="text-terracotta">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {VALID_EMPLOYMENT_TYPES.map((type) => (
                      <label
                        key={type}
                        className={`flex items-center gap-2 p-2.5 rounded border cursor-pointer text-xs transition-colors ${
                          formData.employment_type === type
                            ? "border-forest bg-sand-light/60 font-semibold text-forest"
                            : "border-sand bg-white text-charcoal hover:bg-sand-light/20"
                        }`}
                      >
                        <input
                          type="radio"
                          name="employment_type"
                          value={type}
                          checked={formData.employment_type === type}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              employment_type: e.target.value as typeof formData.employment_type,
                            })
                          }
                          className="accent-forest"
                        />
                        <span>{formatEmploymentType(type)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 2: Description & Overview */}
            <section className="bg-white rounded border border-sand p-6 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-5 border-b border-sand">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded bg-forest text-sand-light flex items-center justify-center text-xs font-bold font-mono">
                    02
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-forest">
                      Job Description &amp; Details
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Full opportunity broadsheet synopsis, requirements, and responsibilities
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-charcoal-muted">
                  {roleDescription.length + keyResponsibilities.length} chars
                </span>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label htmlFor="role_description" className="block text-xs font-semibold text-charcoal mb-1">Role Description</label>
                  <textarea
                    id="role_description"
                    rows={6}
                    value={roleDescription}
                    onChange={(e) => setRoleDescription(e.target.value)}
                    placeholder="Describe the role, its purpose and what the candidate will be doing..."
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest resize-y"
                  />
                </div>
                <div>
                  <label htmlFor="key_responsibilities" className="block text-xs font-semibold text-charcoal mb-1">Key Responsibilities</label>
                  <textarea
                    id="key_responsibilities"
                    rows={6}
                    value={keyResponsibilities}
                    onChange={(e) => setKeyResponsibilities(e.target.value)}
                    placeholder="Enter each responsibility on a new line..."
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest resize-y"
                  />
                </div>
                <div>
                  <label htmlFor="additional_qualifications" className="block text-xs font-semibold text-charcoal mb-1">Additional Qualifications</label>
                  <p className="mb-1 text-xs text-charcoal-muted">Include programming knowledge, project experience, coursework, certifications or other requirements beyond academic eligibility.</p>
                  <textarea
                    id="additional_qualifications"
                    rows={5}
                    value={formData.additional_qualifications}
                    onChange={(e) => setFormData({ ...formData, additional_qualifications: e.target.value })}
                    placeholder="Add optional qualifications beyond academic eligibility..."
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest resize-y"
                  />
                </div>
              </div>
            </section>

            {/* SECTION 3: Eligibility & Skills */}
            <section className="bg-white rounded border border-sand p-6 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-5 border-b border-sand">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded bg-forest text-sand-light flex items-center justify-center text-xs font-bold font-mono">
                    03
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-forest">
                      Eligibility &amp; Target Skills
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Degree requirements, batch cohorts, cut-offs, and technology tags
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label htmlFor="eligibility" className="block text-xs font-semibold text-charcoal mb-1">
                    Candidate Eligibility &amp; Academic Criteria
                  </label>
                  <input
                    id="eligibility"
                    type="text"
                    value={formData.eligibility}
                    onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
                    placeholder="e.g. B.E / B.Tech (2025/2026/2027) with 60% or 6.5 CGPA, no backlogs"
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="experience_required" className="block text-xs font-semibold text-charcoal mb-1">
                      Experience Required
                    </label>
                    <input
                      id="experience_required"
                      type="text"
                      value={formData.experience_required}
                      onChange={(e) => setFormData({ ...formData, experience_required: e.target.value })}
                      placeholder="e.g. 0-1 years"
                      className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest"
                    />
                  </div>
                  <div>
                    <label htmlFor="academic_cutoff" className="block text-xs font-semibold text-charcoal mb-1">
                      Academic Cutoff
                    </label>
                    <input
                      id="academic_cutoff"
                      type="text"
                      value={formData.academic_cutoff}
                      onChange={(e) => setFormData({ ...formData, academic_cutoff: e.target.value })}
                      placeholder="e.g. Minimum 60% throughout academics"
                      className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest"
                    />
                  </div>
                  <div>
                    <label htmlFor="active_backlogs_allowed" className="block text-xs font-semibold text-charcoal mb-1">
                      Active Backlogs Allowed
                    </label>
                    <select
                      id="active_backlogs_allowed"
                      value={formData.active_backlogs_allowed === null ? "unspecified" : String(formData.active_backlogs_allowed)}
                      onChange={(e) => setFormData({
                        ...formData,
                        active_backlogs_allowed: e.target.value === "unspecified" ? null : e.target.value === "true",
                      })}
                      className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest"
                    >
                      <option value="unspecified">Not specified</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                  <fieldset className="min-w-0">
                    <legend className="block text-xs font-semibold text-charcoal mb-1">
                      Target Graduation Batches
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {formData.target_batches.map((batch, index) => (
                        <div key={index} className="flex min-w-0 flex-1 items-center gap-1">
                          <input
                            type="number"
                            step="1"
                            inputMode="numeric"
                            aria-label={`Target graduation batch ${index + 1}`}
                            value={Number.isInteger(batch) ? batch : ""}
                            onChange={(e) => {
                              const nextValue = e.target.value === "" ? Number.NaN : Number(e.target.value);
                              setFormData({
                                ...formData,
                                target_batches: formData.target_batches.map((value, batchIndex) => batchIndex === index ? nextValue : value),
                              });
                            }}
                            placeholder="2026"
                            className="w-full min-w-0 px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest"
                          />
                          <button
                            type="button"
                            onClick={() => setFormData({
                              ...formData,
                              target_batches: formData.target_batches.filter((_, batchIndex) => batchIndex !== index),
                            })}
                            aria-label={`Remove target graduation batch ${index + 1}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-sand text-charcoal-muted hover:bg-sand-light hover:text-terracotta"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, target_batches: [...formData.target_batches, Number.NaN] })}
                        className="inline-flex min-h-9 items-center rounded border border-sand bg-sand-light px-3 text-xs font-medium text-forest hover:bg-sand"
                      >
                        Add batch
                      </button>
                    </div>
                    {fieldErrors.target_batches ? <p className="mt-1 text-xs text-red-700">{fieldErrors.target_batches}</p> : null}
                  </fieldset>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Skills / Keywords
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 p-2 rounded border border-sand bg-sand-light/20 min-h-[44px]">
                    {formData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-sand text-xs font-medium text-charcoal shadow-xs"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="text-charcoal-muted hover:text-terracotta ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <div className="flex items-center gap-1 ml-1 flex-1 min-w-[140px]">
                      <input
                        type="text"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddSkill();
                          }
                        }}
                        placeholder="Add skill tag & press Enter..."
                        className="text-xs bg-transparent focus:outline-none flex-1 py-1 px-1 text-charcoal"
                      />
                      <button
                        type="button"
                        onClick={handleAddSkill}
                        className="px-2 py-0.5 rounded text-[11px] font-medium text-forest bg-sand-light hover:bg-sand border border-sand"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 4: Compensation & Salary */}
            <section className="bg-white rounded border border-sand p-6 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-5 border-b border-sand">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded bg-forest text-sand-light flex items-center justify-center text-xs font-bold font-mono">
                    04
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-forest">
                      Compensation &amp; Remuneration
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Salary disclosure and minimum / maximum range (INR LPA)
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.salary_disclosed}
                    onChange={(e) =>
                      setFormData({ ...formData, salary_disclosed: e.target.checked })
                    }
                    className="w-4 h-4 accent-forest rounded"
                  />
                  <span className="text-xs font-semibold text-charcoal">
                    Salary is publicly disclosed in official announcement
                  </span>
                </label>

                {formData.salary_disclosed && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded bg-sand-light/20 border border-sand">
                    <div>
                      <label htmlFor="salary-min" className="block text-xs font-semibold text-charcoal mb-1">
                        Minimum Salary (Annual)
                      </label>
                      <input
                        id="salary-min"
                        type="number"
                        min="0"
                        step="1000"
                        value={formData.salary_min ?? ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            salary_min: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        placeholder="e.g. 400000"
                        className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest"
                      />
                    </div>

                    <div>
                      <label htmlFor="salary-max" className="block text-xs font-semibold text-charcoal mb-1">
                        Maximum Salary (Annual)
                      </label>
                      <input
                        id="salary-max"
                        type="number"
                        min="0"
                        step="1000"
                        value={formData.salary_max ?? ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            salary_max: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        placeholder="e.g. 600000"
                        className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest"
                      />
                      {fieldErrors.salary_max && (
                        <p className="text-xs text-red-600 mt-1">{fieldErrors.salary_max}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="salary-currency" className="block text-xs font-semibold text-charcoal mb-1">
                        Currency
                      </label>
                      <input
                        id="salary-currency"
                        type="text"
                        value={formData.salary_currency}
                        onChange={(e) =>
                          setFormData({ ...formData, salary_currency: e.target.value.toUpperCase() })
                        }
                        placeholder="INR"
                        className="w-full px-3 py-2 rounded bg-white border border-sand text-sm text-charcoal focus:outline-none focus:border-forest"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* SIDEBAR COLUMN (4 cols): URLs, Lifecycle, SEO & Verification */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* CARD 1: Links & Direct ATS URL */}
            <div className="bg-white rounded border border-sand p-5 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-sand">
                <h3 className="font-serif text-sm font-bold text-forest">
                  Application &amp; Source URLs
                </h3>
                <span className="text-[10px] uppercase font-bold text-forest bg-sand-light px-2 py-0.5 rounded">
                  Trust
                </span>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label htmlFor="application-url" className="block text-xs font-semibold text-charcoal mb-1">
                    Official Application Link <span className="text-terracotta">*</span>
                  </label>
                  <input
                    id="application-url"
                    type="url"
                    value={formData.application_url}
                    onChange={(e) => setFormData({ ...formData, application_url: e.target.value })}
                    placeholder="https://company.taleo.net/careers/..."
                    className={`w-full px-3 py-2 rounded bg-white border text-xs font-mono text-charcoal focus:outline-none focus:border-forest ${
                      fieldErrors.application_url ? "border-red-500" : "border-sand"
                    }`}
                  />
                  {fieldErrors.application_url && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.application_url}</p>
                  )}
                  {formData.application_url && (
                    <a
                      href={formData.application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-forest hover:underline"
                    >
                      <span>Test link in new tab</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>

                <div>
                  <label htmlFor="source-url" className="block text-xs font-semibold text-charcoal mb-1">
                    Original Source / Circular URL
                  </label>
                  <input
                    id="source-url"
                    type="url"
                    value={formData.source_url}
                    onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
                    placeholder="https://careers.company.com/announcements/..."
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
                  />
                </div>
              </div>
            </div>

            {/* CARD 2: Deadlines & Expiry */}
            <div className="bg-white rounded border border-sand p-5 shadow-sm">
              <h3 className="font-serif text-sm font-bold text-forest pb-3 mb-4 border-b border-sand">
                Dates &amp; Schedule
              </h3>

              <div className="flex flex-col gap-4">
                <div>
                  <label htmlFor="date-posted" className="block text-xs font-semibold text-charcoal mb-1">
                    Original Posting Date
                  </label>
                  <input
                    id="date-posted"
                    type="date"
                    value={formData.date_posted}
                    onChange={(e) => setFormData({ ...formData, date_posted: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-xs text-charcoal focus:outline-none focus:border-forest"
                  />
                  <span className="text-[10px] text-charcoal-muted mt-1 block">
                    Enter the date shown on the employer&apos;s original job posting. Leave blank if unavailable.
                  </span>
                </div>
                <div>
                  <label htmlFor="deadline" className="block text-xs font-semibold text-charcoal mb-1">
                    Application Deadline Date
                  </label>
                  <input
                    id="deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-white border border-sand text-xs text-charcoal focus:outline-none focus:border-forest"
                  />
                  <span className="text-[10px] text-charcoal-muted mt-1 block">
                    Displayed on the public card and countdown notice.
                  </span>
                </div>
              </div>
            </div>

            {/* CARD 3: Verification Audit */}
            <div className="bg-white rounded border border-sand p-5 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-sand">
                <h3 className="font-serif text-sm font-bold text-forest">
                  Verification Status
                </h3>
                <span className="text-[10px] font-mono text-charcoal-muted uppercase">Audit</span>
              </div>

              <div className="flex flex-col gap-3">
                <label htmlFor="verification-status" className="block text-xs font-semibold text-charcoal">
                  Editorial Status:
                </label>
                <select
                  id="verification-status"
                  value={formData.verification_status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      verification_status: e.target.value as typeof formData.verification_status,
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-white border border-sand text-xs font-semibold text-charcoal focus:outline-none focus:border-forest"
                >
                  {VALID_VERIFICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status === "verified"
                        ? "✓ Verified by Editorial Desk"
                        : status === "unverified"
                        ? "⚠ Unverified / Needs Audit"
                        : status === "needs_recheck"
                        ? "⟳ Needs Recheck"
                        : "✕ Rejected / Invalid"}
                    </option>
                  ))}
                </select>

                <div className="p-3 rounded bg-sand-light/30 border border-sand text-[11px] text-charcoal-muted">
                  <strong>Verification Note:</strong> Listings with status &ldquo;unverified&rdquo; or &ldquo;rejected&rdquo; will not show a Verified trust badge on public candidate searches.
                </div>
              </div>
            </div>

            {/* CARD 4: Publication Lifecycle */}
            <div className="bg-white rounded border border-sand p-5 shadow-sm">
              <h3 className="font-serif text-sm font-bold text-forest pb-3 mb-4 border-b border-sand">
                Publication Lifecycle
              </h3>

              <div className="flex flex-col gap-3">
                <label htmlFor="publication-status" className="block text-xs font-semibold text-charcoal">
                  Publication Status:
                </label>
                <select
                  id="publication-status"
                  value={formData.publication_status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      publication_status: e.target.value as typeof formData.publication_status,
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-white border border-sand text-xs font-semibold text-charcoal focus:outline-none focus:border-forest"
                >
                  {VALID_PUBLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.toUpperCase()}
                    </option>
                  ))}
                </select>

                <div className="p-3 rounded bg-sand-light/30 border border-sand text-[11px] text-charcoal-muted">
                  Only records in <strong>published</strong> status with valid active deadlines are returned by the public jobs query.
                </div>
              </div>
            </div>

            {/* CARD 5: URL Slug & SEO */}
            <div className="bg-white rounded border border-sand p-5 shadow-sm">
              <h3 className="font-serif text-sm font-bold text-forest pb-3 mb-4 border-b border-sand">
                URL Slug
              </h3>

              <div>
                <label htmlFor="slug" className="block text-xs font-semibold text-charcoal mb-1">
                  Canonical URL Slug:
                </label>
                <input
                  id="slug"
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="auto-generated-slug"
                  className="w-full px-3 py-1.5 rounded bg-sand-light/20 border border-sand text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
                />
                <span className="text-[10px] font-mono text-charcoal-muted mt-1 block truncate">
                  /jobs/{formData.slug || "job-slug"}
                </span>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
