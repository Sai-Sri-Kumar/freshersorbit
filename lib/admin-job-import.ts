import { JobFormData, ValidationResult, validateJobData } from "@/lib/job-schema";

export interface ParsedImportEntry {
  index: number;
  validation: ValidationResult;
}

export type RoleFamilyAssignmentOption = { id: string; name: string; slug?: string; is_active: boolean };

export function validateRoleFamilyAssignment(
  validation: ValidationResult,
  families: RoleFamilyAssignmentOption[],
  options: { familiesError?: string | null; allowInactiveId?: string | null } = {},
): ValidationResult {
  const familyId = validation.data.role_family_id ?? null;
  if (!familyId) return validation;

  let roleFamilyError: string | null = null;
  if (options.familiesError) {
    if (familyId !== options.allowInactiveId) {
      roleFamilyError = "Role Family could not be verified because the registry is unavailable. Retry after it loads, or leave this job unassigned.";
    }
  } else {
    const family = families.find((option) => option.id === familyId);
    if (!family) {
      roleFamilyError = "This Role Family does not exist. Choose an available family or leave this job unassigned.";
    } else if (!family.is_active && familyId !== options.allowInactiveId) {
      roleFamilyError = `Role Family “${family.name}” is inactive. Choose an active family or leave this job unassigned.`;
    }
  }

  if (!roleFamilyError) return validation;
  return {
    ...validation,
    isValid: false,
    errors: { ...validation.errors, role_family_id: roleFamilyError },
  };
}

export function validateRoleFamilyImportEntries(
  entries: ParsedImportEntry[],
  families: RoleFamilyAssignmentOption[],
  familiesError?: string | null,
): ParsedImportEntry[] {
  return entries.map((entry) => ({
    ...entry,
    validation: validateRoleFamilyAssignment(entry.validation, families, { familiesError }),
  }));
}

export type ParsedJobImport =
  | { ok: true; mode: "single" | "bulk"; entries: ParsedImportEntry[] }
  | { ok: false; error: string };

export interface BulkImportOutcome {
  index: number;
  status: "created" | "failed" | "duplicate";
  error?: string;
}

export interface BulkImportSummary {
  submitted: number;
  created: number;
  failed: number;
  skipped: number;
  outcomes: BulkImportOutcome[];
}

export async function runWithImportLock<T>(
  lock: { current: boolean },
  task: () => Promise<T>,
): Promise<T | undefined> {
  if (lock.current) return undefined;
  lock.current = true;
  try {
    return await task();
  } finally {
    lock.current = false;
  }
}

export function parseJobImportJson(text: string): ParsedJobImport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid JSON syntax.",
    };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { ok: false, error: "The JSON array must contain at least one job." };
    }

    return {
      ok: true,
      mode: "bulk",
      entries: parsed.map((job, index) => ({ index: index + 1, validation: validateJobData(job) })),
    };
  }

  return {
    ok: true,
    mode: "single",
    entries: [{ index: 1, validation: validateJobData(parsed) }],
  };
}

export function getBatchDuplicateIndexes(entries: ParsedImportEntry[]): Set<number> {
  const seenSlugs = new Set<string>();
  const duplicateIndexes = new Set<number>();

  for (const entry of entries) {
    if (!entry.validation.isValid) continue;
    const slug = entry.validation.data.slug?.trim().toLowerCase();
    if (!slug) continue;
    if (seenSlugs.has(slug)) duplicateIndexes.add(entry.index);
    else seenSlugs.add(slug);
  }

  return duplicateIndexes;
}

export async function runBulkJobImport(
  entries: ParsedImportEntry[],
  createJob: (job: JobFormData) => Promise<{ status: "created" | "failed" | "duplicate"; error?: string }>,
  onProgress?: (completed: number, total: number) => void,
): Promise<BulkImportSummary> {
  const invalidEntries = entries.filter((entry) => !entry.validation.isValid);
  if (invalidEntries.length > 0) {
    const outcomes = entries.map((entry): BulkImportOutcome => ({
      index: entry.index,
      status: "failed",
      error: entry.validation.isValid
        ? "Import was not started because another job has validation errors."
        : Object.entries(entry.validation.errors).map(([field, message]) => `${field}: ${message}`).join("; "),
    }));
    return { submitted: entries.length, created: 0, failed: entries.length, skipped: 0, outcomes };
  }

  const duplicateIndexes = getBatchDuplicateIndexes(entries);
  const outcomes: BulkImportOutcome[] = [];
  let completed = 0;

  for (const entry of entries) {
    if (!entry.validation.isValid) {
      outcomes.push({ index: entry.index, status: "failed", error: "Validation failed." });
    } else if (duplicateIndexes.has(entry.index)) {
      outcomes.push({ index: entry.index, status: "duplicate", error: "Duplicates an earlier job in this import." });
    } else {
      try {
        const result = await createJob(entry.validation.data);
        outcomes.push({ index: entry.index, ...result });
      } catch (error) {
        outcomes.push({
          index: entry.index,
          status: "failed",
          error: error instanceof Error ? error.message : "Job creation failed.",
        });
      }
    }

    completed += 1;
    onProgress?.(completed, entries.length);
  }

  const created = outcomes.filter((outcome) => outcome.status === "created").length;
  const failed = outcomes.filter((outcome) => outcome.status === "failed").length;
  const skipped = outcomes.filter((outcome) => outcome.status === "duplicate").length;

  return { submitted: entries.length, created, failed, skipped, outcomes };
}

