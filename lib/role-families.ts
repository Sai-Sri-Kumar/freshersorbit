export type RoleFamily = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  industry: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export type RoleFamilyUsageCounts = {
  role_family_id: string;
  job_count: number;
  career_guide_count: number;
};

export type RoleFamilyListItem = RoleFamily & {
  job_count: number | null;
  career_guide_count: number | null;
};

export type RoleFamilyWriteInput = {
  name: string;
  slug: string;
  description: string | null;
  industry: string | null;
  is_active: boolean;
  display_order: number;
};

export type RoleFamilyValidationResult =
  | { isValid: true; data: RoleFamilyWriteInput; errors: Record<string, never> }
  | { isValid: false; errors: Record<string, string> };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isRoleFamilySlug(value: unknown): value is string {
  return typeof value === "string" && SLUG_PATTERN.test(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function slugifyRoleFamilyName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Keep a manually edited slug stable as the display name changes. */
export function roleFamilySlugAfterNameChange(
  name: string,
  currentSlug: string,
  manuallyEdited: boolean,
): string {
  return manuallyEdited ? currentSlug : slugifyRoleFamilyName(name);
}

function optionalText(value: unknown, field: string, errors: Record<string, string>): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    errors[field] = "Must be text.";
    return null;
  }
  return value.trim() || null;
}

export function validateRoleFamilyInput(value: unknown): RoleFamilyValidationResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { isValid: false, errors: { _general: "Role family data must be an object." } };
  }

  const input = value as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const allowedKeys = new Set(["name", "slug", "description", "industry", "is_active", "display_order"]);
  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) errors[key] = "Unsupported field.";
  }
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const slug = typeof input.slug === "string" ? input.slug.trim() : "";

  if (!name) errors.name = "Name is required.";
  if (!slug) errors.slug = "Slug is required.";
  else if (!isRoleFamilySlug(slug)) errors.slug = "Use lowercase letters, numbers and single hyphens.";
  if (typeof input.is_active !== "boolean") errors.is_active = "Choose whether this family is active.";
  if (!Number.isInteger(input.display_order)) errors.display_order = "Display order must be a whole number.";

  const description = optionalText(input.description, "description", errors);
  const industry = optionalText(input.industry, "industry", errors);

  if (Object.keys(errors).length > 0) return { isValid: false, errors };
  return {
    isValid: true,
    data: {
      name,
      slug,
      description,
      industry,
      is_active: input.is_active as boolean,
      display_order: input.display_order as number,
    },
    errors: {},
  };
}
