import "server-only";

import { createAppServerClient } from "@/lib/supabase/server";
import {
  isUuid,
  validateRoleFamilyInput,
  type RoleFamily,
  type RoleFamilyListItem,
  type RoleFamilyUsageCounts,
  type RoleFamilyWriteInput,
} from "@/lib/role-families";

const ROLE_FAMILY_COLUMNS =
  "id, slug, name, description, industry, is_active, display_order, created_at, updated_at";

export class RoleFamilyAuthorizationError extends Error {
  constructor(message = "You are not authorized to manage role families.") {
    super(message);
    this.name = "RoleFamilyAuthorizationError";
  }
}

export class RoleFamilyInputError extends Error {
  constructor(public readonly fieldErrors: Record<string, string>) {
    super("Please correct the role family fields and try again.");
    this.name = "RoleFamilyInputError";
  }
}

async function requireAdminClient() {
  const client = await createAppServerClient();
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError) throw new RoleFamilyAuthorizationError("Unable to verify your admin session. Please sign in again.");
  if (!user) throw new RoleFamilyAuthorizationError("Sign in with an administrator account to manage role families.");

  const { data: membership, error: membershipError } = await client
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (membershipError) throw new RoleFamilyAuthorizationError("Unable to verify administrator access.");
  if (!membership) throw new RoleFamilyAuthorizationError();
  return client;
}

function throwQueryError(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

function throwWriteError(error: { message: string; code?: string; constraint?: string } | null) {
  if (!error) return;
  if (error.code === "23505" || error.constraint === "role_families_slug_key") {
    throw new RoleFamilyInputError({ slug: "A role family with this slug already exists. Choose another slug." });
  }
  throw new Error("Unable to save the role family. Please try again.");
}

function validatedInput(value: unknown): RoleFamilyWriteInput {
  const result = validateRoleFamilyInput(value);
  if (!result.isValid) throw new RoleFamilyInputError(result.errors);
  return result.data;
}

function parseRoleFamily(value: unknown): RoleFamily {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Supabase returned a malformed role family.");
  }
  const row = value as Record<string, unknown>;
  if (
    !isUuid(row.id) || typeof row.name !== "string" || !row.name.trim() ||
    typeof row.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) ||
    !(row.description === null || typeof row.description === "string") ||
    !(row.industry === null || typeof row.industry === "string") ||
    typeof row.is_active !== "boolean" || !Number.isInteger(row.display_order) ||
    typeof row.created_at !== "string" || typeof row.updated_at !== "string"
  ) {
    throw new Error("Supabase returned a malformed role family.");
  }
  return row as unknown as RoleFamily;
}

function parseCount(value: unknown, field: string): number {
  const count = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error(`Role family usage count ${field} is invalid.`);
  return count;
}

async function readFamilies(client: Awaited<ReturnType<typeof createAppServerClient>>) {
  const { data, error } = await client
    .from("role_families")
    .select(ROLE_FAMILY_COLUMNS)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true })
    .order("id", { ascending: true });
  throwQueryError("Unable to load role families", error);
  if (!Array.isArray(data)) throw new Error("Unable to load role families: Supabase returned no list data.");
  return data.map(parseRoleFamily);
}

async function readUsageCounts(client: Awaited<ReturnType<typeof createAppServerClient>>) {
  const { data, error } = await client
    .from("role_family_usage_counts")
    .select("role_family_id, job_count, career_guide_count")
    .order("role_family_id", { ascending: true });
  throwQueryError("Unable to load role family usage counts", error);
  if (!Array.isArray(data)) throw new Error("Unable to load role family usage counts: Supabase returned no list data.");

  const counts = new Map<string, RoleFamilyUsageCounts>();
  for (const value of data) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Unable to load role family usage counts: Supabase returned malformed data.");
    }
    const row = value as Record<string, unknown>;
    if (!isUuid(row.role_family_id) || counts.has(row.role_family_id)) {
      throw new Error("Unable to load role family usage counts: Supabase returned malformed data.");
    }
    counts.set(row.role_family_id, {
      role_family_id: row.role_family_id,
      job_count: parseCount(row.job_count, "job_count"),
      career_guide_count: parseCount(row.career_guide_count, "career_guide_count"),
    });
  }
  return counts;
}

export async function fetchRoleFamiliesForAdmin(): Promise<RoleFamily[]> {
  return readFamilies(await requireAdminClient());
}

export async function fetchRoleFamilyByIdForAdmin(id: string): Promise<RoleFamily | null> {
  const client = await requireAdminClient();
  if (!isUuid(id)) return null;
  const { data, error } = await client
    .from("role_families")
    .select(ROLE_FAMILY_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  throwQueryError("Unable to load role family", error);
  return data ? parseRoleFamily(data) : null;
}

export async function fetchRoleFamilyUsageCountsForAdmin(): Promise<RoleFamilyUsageCounts[]> {
  const counts = await readUsageCounts(await requireAdminClient());
  return [...counts.values()].sort((a, b) => a.role_family_id.localeCompare(b.role_family_id));
}

/** Load family metadata and counts in one authenticated session. A failed count view remains visibly unavailable. */
export async function fetchRoleFamilyManagementDataForAdmin(): Promise<{
  families: RoleFamilyListItem[];
  usageError: string | null;
}> {
  const client = await requireAdminClient();
  const [families, usageResult] = await Promise.all([
    readFamilies(client),
    readUsageCounts(client).then((counts) => ({ counts, error: null as string | null }))
      .catch((error: unknown) => ({ counts: null, error: error instanceof Error ? error.message : "Usage counts are unavailable." })),
  ]);

  if (usageResult.error || !usageResult.counts) {
    return {
      families: families.map((family) => ({ ...family, job_count: null, career_guide_count: null })),
      usageError: usageResult.error || "Usage counts are unavailable.",
    };
  }

  const missingCount = families.some((family) => !usageResult.counts?.has(family.id));
  if (missingCount) {
    return {
      families: families.map((family) => ({ ...family, job_count: null, career_guide_count: null })),
      usageError: "Usage counts are unavailable for one or more role families.",
    };
  }

  return {
    families: families.map((family) => {
      const count = usageResult.counts!.get(family.id)!;
      return { ...family, job_count: count.job_count, career_guide_count: count.career_guide_count };
    }),
    usageError: null,
  };
}

export async function createRoleFamilyForAdmin(input: unknown): Promise<RoleFamily> {
  const client = await requireAdminClient();
  const data = validatedInput(input);
  const { data: created, error } = await client
    .from("role_families")
    .insert(data)
    .select(ROLE_FAMILY_COLUMNS)
    .single();
  throwWriteError(error);
  if (!created) throw new Error("Unable to save the role family: Supabase returned no created record.");
  return parseRoleFamily(created);
}

export async function updateRoleFamilyForAdmin(id: string, input: unknown): Promise<RoleFamily> {
  const client = await requireAdminClient();
  if (!isUuid(id)) throw new RoleFamilyInputError({ id: "Role family ID must be a valid UUID." });
  const data = validatedInput(input);
  const { data: updated, error } = await client
    .from("role_families")
    .update(data)
    .eq("id", id)
    .select(ROLE_FAMILY_COLUMNS)
    .single();
  throwWriteError(error);
  if (!updated) throw new Error("Unable to save the role family: Supabase returned no updated record.");
  return parseRoleFamily(updated);
}

export async function setRoleFamilyActiveForAdmin(id: string, isActive: boolean): Promise<RoleFamily> {
  const client = await requireAdminClient();
  if (!isUuid(id)) throw new RoleFamilyInputError({ id: "Role family ID must be a valid UUID." });
  if (typeof isActive !== "boolean") throw new RoleFamilyInputError({ is_active: "Choose whether this family is active." });
  const { data, error } = await client
    .from("role_families")
    .update({ is_active: isActive })
    .eq("id", id)
    .select(ROLE_FAMILY_COLUMNS)
    .single();
  throwWriteError(error);
  if (!data) throw new Error("Unable to update role family status: Supabase returned no updated record.");
  return parseRoleFamily(data);
}
