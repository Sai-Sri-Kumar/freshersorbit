import "server-only";

import { randomUUID } from "node:crypto";
import { createAppServerClient } from "@/lib/supabase/server";
import { supabase } from "@/lib/supabase/client";
import {
  CAREER_GUIDE_CONTENT_VERSION,
  withCareerGuideUpdatedAt,
  validateCareerGuide,
  type CareerGuide,
  type CareerGuideDirectoryEntry,
  type CareerGuidePublicationStatus,
  type PublishedCareerGuide,
  isValidCareerGuideTimestamp,
} from "@/lib/career-guides";
import { isUuid } from "@/lib/role-families";
import type {
  CareerGuideDirectoryGuide,
  CareerGuideDirectoryRoleFamily,
} from "@/lib/career-guide-directory";

const CAREER_GUIDE_COLUMNS = `
  id,
  title,
  slug,
  role_family_id,
  role_family,
  short_description,
  content,
  content_version,
  publication_status,
  meta_title,
  meta_description,
  created_at,
  updated_at,
  published_at
`;

function requirePublicClient() {
  if (!supabase) throw new Error("Supabase public environment variables are not configured.");
  return supabase;
}

function parseGuideRow(value: unknown): CareerGuide {
  const result = validateCareerGuide(value);
  if (!result.isValid) {
    const id = typeof value === "object" && value !== null && "id" in value ? String(value.id) : "unknown";
    const details = Object.entries(result.errors).map(([field, message]) => `${field}: ${message}`).join("; ");
    throw new Error(`Invalid Career Guide record ${id}: ${details}`);
  }
  return result.data;
}

function asPublishedGuide(guide: CareerGuide): PublishedCareerGuide | null {
  return guide.publication_status === "published" ? guide : null;
}

function throwQueryError(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

export class CareerGuideInputError extends Error {
  constructor(public readonly fieldErrors: Record<string, string>) {
    super("Please correct the Career Guide fields and try again.");
    this.name = "CareerGuideInputError";
  }
}

function validateWriteRecord(record: unknown): CareerGuide {
  const result = validateCareerGuide(record);
  if (!result.isValid) throw new CareerGuideInputError(result.errors);
  return result.data;
}

function throwWriteError(context: string, error: { message: string; code?: string } | null) {
  if (!error) return;
  if (error.code === "23505") {
    throw new Error("A Career Guide with this slug already exists. Choose another slug.");
  }
  throw new Error(`${context}: ${error.message}`);
}

function getWriteFields(input: unknown) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new CareerGuideInputError({ _general: "Career Guide submission must be an object." });
  }
  const value = input as Record<string, unknown>;
  return {
    title: value.title,
    slug: value.slug,
    role_family_id: value.role_family_id,
    short_description: value.short_description,
    content: value.content,
    publication_status: value.publication_status as CareerGuidePublicationStatus,
    meta_title: value.meta_title,
    meta_description: value.meta_description,
  };
}

async function requireRoleFamilyForWrite(
  client: Awaited<ReturnType<typeof createAppServerClient>>,
  roleFamilyId: unknown,
  allowInactiveId: string | null = null,
): Promise<{ id: string; slug: string; name: string; is_active: boolean }> {
  if (!isUuid(roleFamilyId)) {
    throw new CareerGuideInputError({ role_family_id: "Select a valid Role Family." });
  }

  const { data, error } = await client
    .from("role_families")
    .select("id, slug, name, description, industry, is_active, display_order, created_at, updated_at")
    .eq("id", roleFamilyId)
    .maybeSingle();
  throwQueryError("Unable to verify the selected Role Family", error);

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new CareerGuideInputError({ role_family_id: "The selected Role Family does not exist." });
  }
  const family = data as Record<string, unknown>;
  if (
    family.id !== roleFamilyId
    || typeof family.slug !== "string"
    || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(family.slug)
    || typeof family.name !== "string"
    || typeof family.is_active !== "boolean"
  ) {
    throw new Error("Supabase returned a malformed Role Family record.");
  }
  if (!family.is_active && roleFamilyId !== allowInactiveId) {
    throw new CareerGuideInputError({ role_family_id: `Role Family “${family.name}” is inactive. Select an active family.` });
  }
  return family as { id: string; slug: string; name: string; is_active: boolean };
}

/** The database trigger owns this compatibility value; never send it in writes. */
function withoutLegacyRoleFamily<T extends CareerGuide>(guide: T) {
  const payload = { ...guide };
  Reflect.deleteProperty(payload, "role_family");
  return payload as Omit<T, "role_family">;
}

async function requireAdminClient() {
  const client = await createAppServerClient();
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError) throw new Error(`Unable to verify admin session: ${userError.message}`);
  if (!user) throw new Error("Authentication is required to access Career Guides administration.");

  const { data: membership, error: membershipError } = await client
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (membershipError) throw new Error(`Unable to verify admin membership: ${membershipError.message}`);
  if (!membership) throw new Error("Admin authorization is required to access Career Guides administration.");

  return client;
}

export async function fetchPublishedCareerGuides(): Promise<PublishedCareerGuide[]> {
  const client = requirePublicClient();
  const { data, error } = await client
    .from("career_guides")
    .select(CAREER_GUIDE_COLUMNS)
    .eq("publication_status", "published")
    .not("published_at", "is", null)
    .order("title", { ascending: true })
    .order("id", { ascending: true });

  throwQueryError("Unable to load published Career Guides", error);
  if (!Array.isArray(data)) {
    throw new Error("Unable to load published Career Guides: Supabase returned no list data.");
  }
  return data
    .map((row: unknown) => parseGuideRow(row))
    .map(asPublishedGuide)
    .filter((guide): guide is PublishedCareerGuide => guide !== null);
}

/** Fetch only the fields needed by public guide cards, never the JSONB body. */
export async function fetchPublishedCareerGuideDirectoryEntries(): Promise<CareerGuideDirectoryEntry[]> {
  const client = requirePublicClient();
  const { data, error } = await client
    .from("career_guides_public")
    .select("id, title, slug, role_family, short_description, published_at, publication_status")
    .eq("publication_status", "published")
    .not("published_at", "is", null)
    .order("title", { ascending: true })
    .order("id", { ascending: true });

  throwQueryError("Unable to load published Career Guide directory", error);
  if (!Array.isArray(data)) {
    throw new Error("Unable to load published Career Guide directory: Supabase returned no list data.");
  }

  return data.flatMap((row: unknown) => {
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      throw new Error("Invalid public Career Guide directory record.");
    }
    const entry = row as Record<string, unknown>;
    if (entry.publication_status !== "published" || !isValidCareerGuideTimestamp(entry.published_at)) return [];
    if (
      typeof entry.id !== "string"
      || typeof entry.title !== "string"
      || !entry.title.trim()
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(entry.slug))
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(entry.role_family))
      || typeof entry.short_description !== "string"
      || !entry.short_description.trim()
    ) {
      throw new Error("Invalid public Career Guide directory record.");
    }
    return [entry as unknown as CareerGuideDirectoryEntry];
  });
}

/** Fetch only published guides assigned to the exact Role Family UUID. */
export async function fetchPublishedCareerGuidesForRoleFamily(
  roleFamilyId: string | null | undefined,
  excludeGuideId: string,
  limit = 4,
): Promise<CareerGuideDirectoryEntry[]> {
  if (!isUuid(roleFamilyId) || !isUuid(excludeGuideId)) return [];

  const client = requirePublicClient();
  const safeLimit = Math.max(1, Math.min(4, Math.floor(Number.isFinite(limit) ? limit : 4)));
  const { data, error } = await client
    .from("career_guides")
    .select("id, title, slug, role_family_id, role_family, short_description, published_at, publication_status")
    .eq("role_family_id", roleFamilyId)
    .neq("id", excludeGuideId)
    .eq("publication_status", "published")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(safeLimit);

  throwQueryError("Unable to load related Career Guides", error);
  if (!Array.isArray(data)) {
    throw new Error("Unable to load related Career Guides: Supabase returned no list data.");
  }

  const relatedGuides: CareerGuideDirectoryEntry[] = [];
  for (const value of data as unknown[]) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Invalid related Career Guide record.");
    }
    const entry = value as Record<string, unknown>;
    if (
      entry.id === excludeGuideId
      || entry.role_family_id !== roleFamilyId
      || entry.publication_status !== "published"
      || !isValidCareerGuideTimestamp(entry.published_at)
    ) continue;
    if (
      !isUuid(entry.id)
      || typeof entry.title !== "string"
      || !entry.title.trim()
      || typeof entry.slug !== "string"
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug)
      || typeof entry.role_family !== "string"
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.role_family)
      || typeof entry.short_description !== "string"
      || !entry.short_description.trim()
    ) {
      throw new Error("Invalid related Career Guide record.");
    }
    relatedGuides.push(entry as unknown as CareerGuideDirectoryEntry);
  }

  return relatedGuides.slice(0, safeLimit);
}

/**
 * Loads public directory cards with registry names and active filter options.
 * The validated public view remains the source of guide eligibility; a small
 * relationship query supplies role_family_id because the view predates that
 * column and deliberately contains no JSONB content.
 */
export async function fetchCareerGuideDirectoryDataForPublic(): Promise<{
  guides: CareerGuideDirectoryGuide[];
  roleFamilies: CareerGuideDirectoryRoleFamily[];
}> {
  const client = requirePublicClient();
  const [guides, familyResult] = await Promise.all([
    fetchPublishedCareerGuideDirectoryEntries(),
    client
      .from("role_families")
      .select("id, name, is_active, display_order")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  throwQueryError("Unable to load public Role Families for Career Guides", familyResult.error);
  if (!Array.isArray(familyResult.data)) {
    throw new Error("Unable to load public Role Families for Career Guides: Supabase returned no list data.");
  }

  const allFamilies = new Map<string, CareerGuideDirectoryRoleFamily>();
  for (const value of familyResult.data as unknown[]) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Invalid public Role Family record.");
    }
    const row = value as Record<string, unknown>;
    if (
      !isUuid(row.id)
      || typeof row.name !== "string"
      || !row.name.trim()
      || typeof row.is_active !== "boolean"
      || typeof row.display_order !== "number"
      || !Number.isInteger(row.display_order)
      || allFamilies.has(row.id)
    ) {
      throw new Error("Invalid public Role Family record.");
    }
    allFamilies.set(row.id, {
      id: row.id,
      name: row.name.trim(),
      is_active: row.is_active,
      display_order: row.display_order,
    });
  }

  const familyIdByGuideId = new Map<string, string | null>();
  if (guides.length > 0) {
    const guideIds = guides.map((guide) => guide.id);
    const { data: relationRows, error: relationError } = await client
      .from("career_guides")
      .select("id, role_family_id")
      .in("id", guideIds)
      .eq("publication_status", "published")
      .not("published_at", "is", null);

    throwQueryError("Unable to load Career Guide Role Family assignments", relationError);
    if (!Array.isArray(relationRows)) {
      throw new Error("Unable to load Career Guide Role Family assignments: Supabase returned no list data.");
    }

    for (const value of relationRows as unknown[]) {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new Error("Invalid Career Guide Role Family assignment record.");
      }
      const row = value as Record<string, unknown>;
      if (
        typeof row.id !== "string"
        || !guideIds.includes(row.id)
        || (row.role_family_id !== null && !isUuid(row.role_family_id))
        || familyIdByGuideId.has(row.id)
      ) {
        throw new Error("Invalid Career Guide Role Family assignment record.");
      }
      familyIdByGuideId.set(row.id, row.role_family_id as string | null);
    }

    if (familyIdByGuideId.size !== guides.length) {
      throw new Error("Unable to load Career Guide Role Family assignments for every published directory entry.");
    }
  }

  return {
    guides: guides.map((guide) => {
      const roleFamilyId = familyIdByGuideId.get(guide.id) ?? null;
      return {
        ...guide,
        role_family_id: roleFamilyId,
        role_family_name: roleFamilyId ? allFamilies.get(roleFamilyId)?.name ?? null : null,
      };
    }),
    roleFamilies: [...allFamilies.values()].filter((family) => family.is_active),
  };
}

/** Read sitemap slugs for published guides only; never selects guide content. */
export async function fetchPublishedCareerGuideSitemapEntries(): Promise<Array<{ slug: string; updated_at: string | null }>> {
  const client = requirePublicClient();
  const { data, error } = await client
    .from("career_guides_public")
    .select("slug, updated_at, published_at, publication_status")
    .eq("publication_status", "published")
    .not("published_at", "is", null)
    .order("slug", { ascending: true });

  throwQueryError("Unable to load Career Guide sitemap entries", error);
  if (!Array.isArray(data)) {
    throw new Error("Unable to load Career Guide sitemap entries: Supabase returned no list data.");
  }
  return data.flatMap((row: unknown) => {
    if (typeof row !== "object" || row === null || Array.isArray(row)) return [];
    const entry = row as Record<string, unknown>;
    if (
      typeof entry.slug !== "string"
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug)
      || entry.publication_status !== "published"
      || !isValidCareerGuideTimestamp(entry.published_at)
    ) return [];
    return [{ slug: entry.slug, updated_at: typeof entry.updated_at === "string" ? entry.updated_at : null }];
  });
}

export async function fetchPublishedCareerGuideBySlug(slug: string): Promise<PublishedCareerGuide | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;

  const client = requirePublicClient();
  const { data, error } = await client
    .from("career_guides")
    .select(CAREER_GUIDE_COLUMNS)
    .eq("slug", slug)
    .eq("publication_status", "published")
    .not("published_at", "is", null)
    .maybeSingle();

  throwQueryError("Unable to load published Career Guide", error);
  if (!data) return null;
  return asPublishedGuide(parseGuideRow(data));
}

export async function fetchCareerGuideByIdForAdmin(id: string): Promise<CareerGuide | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;

  const client = await requireAdminClient();
  const { data, error } = await client
    .from("career_guides")
    .select(CAREER_GUIDE_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  throwQueryError("Unable to load Career Guide for administration", error);
  return data ? parseGuideRow(data) : null;
}

export async function fetchAllCareerGuidesForAdmin(): Promise<CareerGuide[]> {
  const client = await requireAdminClient();
  const { data, error } = await client
    .from("career_guides")
    .select(CAREER_GUIDE_COLUMNS)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: true });

  throwQueryError("Unable to load Career Guides for administration", error);
  if (!Array.isArray(data)) {
    throw new Error("Unable to load Career Guides for administration: Supabase returned no list data.");
  }
  return data.map((row: unknown) => parseGuideRow(row));
}

export async function createCareerGuideForAdmin(input: unknown): Promise<CareerGuide> {
  const client = await requireAdminClient();
  const now = new Date().toISOString();
  const fields = getWriteFields(input);
  const roleFamily = await requireRoleFamilyForWrite(client, fields.role_family_id);
  const candidate = validateWriteRecord({
    ...fields,
    role_family_id: roleFamily.id,
    role_family: roleFamily.slug,
    id: randomUUID(),
    content_version: CAREER_GUIDE_CONTENT_VERSION,
    created_at: now,
    updated_at: now,
    published_at: fields.publication_status === "published" ? now : null,
  });

  const { data, error } = await client
    .from("career_guides")
    // The generated Supabase insert type does not distribute this validated status union.
    .insert(withoutLegacyRoleFamily(candidate) as never)
    .select(CAREER_GUIDE_COLUMNS)
    .single();

  throwWriteError("Unable to create Career Guide", error);
  if (!data) throw new Error("Unable to create Career Guide: Supabase returned no created record.");
  return parseGuideRow(data);
}

export async function updateCareerGuideForAdmin(id: string, input: unknown): Promise<CareerGuide> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new CareerGuideInputError({ id: "Must be a valid UUID." });
  }

  const client = await requireAdminClient();
  const { data: existingData, error: existingError } = await client
    .from("career_guides")
    .select(CAREER_GUIDE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  throwQueryError("Unable to load Career Guide for update", existingError);
  if (!existingData) throw new Error("Career Guide not found.");

  const existing = parseGuideRow(existingData);
  const fields = getWriteFields(input);
  const roleFamilyId = fields.role_family_id === undefined
    ? existing.role_family_id
    : fields.role_family_id;
  const roleFamily = await requireRoleFamilyForWrite(
    client,
    roleFamilyId,
    existing.role_family_id,
  );
  const now = new Date().toISOString();
  const publishedAt = fields.publication_status === "published"
    ? existing.publication_status === "published" ? existing.published_at : now
    : null;
  const candidate = validateWriteRecord(withCareerGuideUpdatedAt({
    ...fields,
    role_family_id: roleFamily.id,
    role_family: roleFamily.slug,
    id: existing.id,
    content_version: existing.content_version,
    created_at: existing.created_at,
    published_at: publishedAt,
  }, new Date(now)));

  const { data, error } = await client
    .from("career_guides")
    .update(withoutLegacyRoleFamily(candidate))
    .eq("id", id)
    .select(CAREER_GUIDE_COLUMNS)
    .single();

  throwWriteError("Unable to update Career Guide", error);
  if (!data) throw new Error("Unable to update Career Guide: Supabase returned no updated record.");
  return parseGuideRow(data);
}

export async function deleteCareerGuideForAdmin(id: string): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new CareerGuideInputError({ id: "Must be a valid UUID." });
  }

  const client = await requireAdminClient();
  const { error } = await client
    .from("career_guides")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Unable to delete Career Guide: ${error.message}`);
  }
}
