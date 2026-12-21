// Reusable Supabase public client
import { createClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import { PUBLIC_JOBS_PAGE_SIZE, type PublicListing } from "@/lib/public-listings";
import { formatKolkataDateTime, todayKolkata } from "@/lib/helpers/date";
import { ROLE_FAMILIES, roleFamilyTitleRegex } from "@/lib/role-matching";
import { isUuid } from "@/lib/role-families";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const NON_IT_ROLE_FAMILY_NAMES = [
  "Digital Marketing",
  "Human Resources",
  "Finance & Accounting",
  "Sales & Business Development",
  "Operations & Supply Chain",
] as const;

/**
 * Browser client for authenticated sessions (login/logout) using SSR cookies.
 */
export function createBrowserSupabaseClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase public environment variables");
  }
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

/**
 * Public Supabase client for read‑only operations.
 * If environment variables are missing, `supabase` will be `null`.
 */
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export type SupabaseJobRow = {
    id: string;
    role_family_id?: string | null;
    career_guide_id?: string | null;
    slug: string;
    title: string;
    company_name: string;
    role_description: string | null;
    key_responsibilities: string | null;
    additional_qualifications?: string | null;
    location: string | null;
    employment_type: PublicListing["employmentType"];
    eligibility: string | null;
    experience_required?: string | null;
    target_batches?: number[] | null;
    active_backlogs_allowed?: boolean | null;
    academic_cutoff?: string | null;
    skills: string[] | null;
    deadline: string | null;
    source_url: string | null;
    application_url: string | null;
    publication_status: string;
    verification_status: string;
    created_at: string;
    salary_min: number | null;
    salary_max: number | null;
    salary_currency: string | null;
    salary_disclosed: boolean;
    date_posted: string | null;
    published_at: string | null;
    expires_at: string | null;
};

export type JobDiscoveryFilters = {
  searchQuery: string;
  locationFilter: string;
  employmentTypeFilter: "all" | PublicListing["employmentType"];
  activeFilter: string;
  sortBy: string;
  roleFamilyId?: string | null;
  recommendationSourceSlug?: string;
};

export type PublicJobsPage = {
  jobs: PublicListing[];
  count: number;
};

function formatEmploymentType(value: string): PublicListing["employmentType"] {
  const normalized = value.toLowerCase().replace(/[ _-]+/g, " ").trim();
  switch (normalized) {
    case "internship": return "Internship";
    case "part time": return "Part-Time";
    case "contract": return "Contract";
    case "graduate trainee": return "Graduate Trainee";
    case "off campus drive": return "Off-Campus Drive";
    default: return "Full-Time";
  }
}

function getCity(location: string | null): PublicListing["city"] {
  const normalized = (location ?? "").toLowerCase();
  if (normalized.includes("remote")) return "remote";
  if (normalized.includes("bengaluru") || normalized.includes("bangalore")) return "bengaluru";
  if (normalized.includes("hyderabad")) return "hyderabad";
  if (normalized.includes("pune")) return "pune";
  if (normalized.includes("chennai")) return "chennai";
  return "other";
}

export function mapJob(row: SupabaseJobRow): PublicListing {
  return {
    id: row.id,
    roleFamilyId: row.role_family_id ?? null,
    slug: row.slug,
    company: row.company_name,
    initial: row.company_name.charAt(0).toUpperCase(),
    location: row.location ?? "Location not specified",
    city: getCity(row.location),
    employmentType: formatEmploymentType(row.employment_type),
    category: row.employment_type.toLowerCase() === "internship" ? "internships" : "it-software",
    batch: [],
    title: row.title,
    eligibility: row.eligibility ?? "Not disclosed",
    experienceRequired: row.experience_required ?? null,
    targetBatches: row.target_batches ?? null,
    activeBacklogsAllowed: row.active_backlogs_allowed ?? null,
    academicCutoff: row.academic_cutoff ?? null,
    educationCutoff: undefined,
    backlogsAllowed: undefined,
    compensationLabel: row.salary_disclosed ? "Salary" : "Not disclosed",
    compensationValue:
      row.salary_disclosed && row.salary_min != null && row.salary_max != null
        ? `${row.salary_currency ?? "INR"} ${row.salary_min}–${row.salary_max}`
        : "Not disclosed",
    compensationDetails: undefined,
    datePosted: row.date_posted ?? null,
    deadline: row.deadline ?? undefined,
    source: row.source_url ?? "",
    listedDate: formatKolkataDateTime(row.created_at),
    badge: row.verification_status,
    tags: row.skills ?? [],
    skills: row.skills ?? [],
    roleDescription: row.role_description ?? "",
    keyResponsibilities: row.key_responsibilities ?? "",
    additionalQualifications: row.additional_qualifications ?? null,
    responsibilities: [],
    selectionProcess: [],
    officialApplicationUrl: row.application_url || null,
    isOpen: row.publication_status === "published",
    isVerified: row.verification_status === "verified",
    isIllustrative: false,
    highlighted: false,
  };
}

function quotePostgrestValue(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}

function escapeLikeLiteral(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export const PUBLIC_LISTING_COLUMNS = `
  id,
  slug,
  title,
  company_name,
  role_description,
  key_responsibilities,
  location,
  employment_type,
  eligibility,
  experience_required,
  target_batches,
  active_backlogs_allowed,
  academic_cutoff,
  skills,
  deadline,
  source_url,
  application_url,
  publication_status,
  verification_status,
  created_at,
  salary_min,
  salary_max,
  salary_currency,
  salary_disclosed,
  date_posted
`;

export const SIMILAR_CANDIDATE_COLUMNS = `
  id,
  role_family_id,
  slug,
  title,
  company_name,
  location,
  employment_type,
  eligibility,
  experience_required,
  target_batches,
  active_backlogs_allowed,
  academic_cutoff,
  skills,
  deadline,
  source_url,
  application_url,
  publication_status,
  verification_status,
  created_at,
  salary_min,
  salary_max,
  salary_currency,
  salary_disclosed
`;

type PublicEligibilityContext = { today: string; now: string };

export function createPublicJobsQuery(
  columns: string = PUBLIC_LISTING_COLUMNS,
  eligibility: PublicEligibilityContext = { today: todayKolkata(), now: new Date().toISOString() },
  includeExactCount = true,
) {
  if (!supabase) {
    throw new Error("Supabase public environment variables are not configured.");
  }

  return supabase
    .from("jobs")
    .select(columns, includeExactCount ? { count: "exact" } : undefined)
    .eq("publication_status", "published")
    .eq("verification_status", "verified")
    .or(`deadline.is.null,deadline.gte.${eligibility.today}`)
    .or(`expires_at.is.null,expires_at.gt.${eligibility.now}`);
}

type PublicJobsQuery = ReturnType<typeof createPublicJobsQuery>;

export function applyDiscoveryFilters(
  initialQuery: PublicJobsQuery,
  filters: JobDiscoveryFilters,
) {
  let query = initialQuery;

  const searchTerm = filters.searchQuery.trim();
  if (searchTerm) {
    const pattern = quotePostgrestValue(`%${escapeLikeLiteral(searchTerm)}%`);
    const skillVariants = new Set([
      searchTerm,
      searchTerm.toLowerCase(),
      searchTerm.replace(/\b\w/g, (character) => character.toUpperCase()),
    ]);
    query = query.or([
      `title.ilike.${pattern}`,
      `company_name.ilike.${pattern}`,
      `eligibility.ilike.${pattern}`,
      `location.ilike.${pattern}`,
      `role_description.ilike.${pattern}`,
      `key_responsibilities.ilike.${pattern}`,
      ...[...skillVariants].map((skill) => `skills.cs.{${quotePostgrestValue(skill)}}`),
    ].join(","));
  }

  if (filters.locationFilter !== "all") {
    const locations: Record<string, string[]> = {
      bengaluru: ["bengaluru", "bangalore"],
      hyderabad: ["hyderabad"],
      pune: ["pune"],
      chennai: ["chennai"],
      remote: ["remote"],
    };
    const alternatives = locations[filters.locationFilter] ?? [filters.locationFilter];
    if (alternatives.length === 1) {
      query = query.ilike("location", `%${alternatives[0]}%`);
    } else {
      query = query.or(alternatives.map((term) => `location.ilike.%${term}%`).join(","));
    }
  }

  const employmentTypeValues: Partial<Record<PublicListing["employmentType"], string>> = {
    "Full-Time": "full_time",
    "Part-Time": "part_time",
    Internship: "internship",
    Contract: "contract",
    "Graduate Trainee": "graduate_trainee",
    "Off-Campus Drive": "off_campus_drive",
  };
  if (filters.employmentTypeFilter !== "all") {
    const value = employmentTypeValues[filters.employmentTypeFilter];
    if (value) query = query.eq("employment_type", value);
  }

  if (filters.activeFilter === "IT & Software") {
    query = query.neq("employment_type", "internship");
  } else if (filters.activeFilter === "Non IT") {
    query = query.in("role_families.name", [...NON_IT_ROLE_FAMILY_NAMES]);
  } else if (filters.activeFilter === "Graduate Internships") {
    query = query.eq("employment_type", "internship");
  } else if (filters.activeFilter === "Remote Entry") {
    query = query.ilike("location", "%remote%");
  }

  if (filters.roleFamilyId) {
    query = applyRoleFamilyFilter(query, filters.roleFamilyId);
  }

  return query;
}

export function applySort(query: PublicJobsQuery, sortBy: string) {
  if (sortBy === "deadline") {
    return query
      .order("deadline", { ascending: true, nullsFirst: true })
      .order("id", { ascending: true });
  }
  if (sortBy === "ctc") {
    return query
      .order("salary_disclosed", { ascending: false })
      .order("salary_min", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });
  }
  return query
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });
}

function applyRoleFamilyFilter(query: PublicJobsQuery, roleFamilyId: string): PublicJobsQuery {
  if (isUuid(roleFamilyId)) return query.eq("role_family_id", roleFamilyId);

  const roleIndex = ROLE_FAMILIES.findIndex((family) => family.id === roleFamilyId);
  const selectedFamily = ROLE_FAMILIES[roleIndex];
  if (!selectedFamily) return query;

  query = query.or(`title.imatch.${quotePostgrestValue(roleFamilyTitleRegex(selectedFamily))}`);
  for (const higherPriorityFamily of ROLE_FAMILIES.slice(0, roleIndex)) {
    query = query.not("title", "imatch", quotePostgrestValue(roleFamilyTitleRegex(higherPriorityFamily)));
  }
  return query;
}

/** Fetch one filtered, sorted page; Supabase applies the same RLS as the anon client. */
export async function fetchPublicJobsPage(
  filters: JobDiscoveryFilters,
  offset: number,
): Promise<PublicJobsPage> {
  if (filters.recommendationSourceSlug) {
    const params = new URLSearchParams({
      job: filters.recommendationSourceSlug,
      offset: String(Math.max(0, Math.floor(offset))),
      q: filters.searchQuery,
      location: filters.locationFilter,
      employment_type: filters.employmentTypeFilter,
      category: filters.activeFilter,
      sort: filters.sortBy,
    });
    if (filters.roleFamilyId) params.set("role", filters.roleFamilyId);

    const response = await fetch(`/api/public/similar-jobs?${params.toString()}`);
    if (!response.ok) throw new Error("Unable to load similar public jobs.");
    return response.json() as Promise<PublicJobsPage>;
  }

  const from = Math.max(0, Math.floor(offset));
  const columns = filters.activeFilter === "Non IT"
    ? `${PUBLIC_LISTING_COLUMNS}, role_families!inner(name)`
    : PUBLIC_LISTING_COLUMNS;
  const { data, count, error } = await applySort(
    applyDiscoveryFilters(createPublicJobsQuery(columns), filters),
    filters.sortBy,
  ).range(from, from + PUBLIC_JOBS_PAGE_SIZE - 1);

  if (error) {
    throw new Error(`Unable to load public jobs: ${error.message}`);
  }

  return {
    jobs: ((data ?? []) as unknown as SupabaseJobRow[]).map(mapJob),
    count: count ?? 0,
  };
}

/** Fetch publicly eligible jobs assigned to the exact Career Guide Role Family. */
export async function fetchPublicJobsForRoleFamily(
  roleFamilyId: string,
  limit = 6,
): Promise<PublicListing[]> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleFamilyId)) {
    return [];
  }

  const columns = `${PUBLIC_LISTING_COLUMNS}, role_family_id`;
  const from = createPublicJobsQuery(columns, undefined, false)
    .eq("role_family_id", roleFamilyId);
  const safeLimit = Math.max(1, Math.min(12, Math.floor(limit)));
  const { data, error } = await applySort(from, "newest").range(0, safeLimit - 1);

  if (error) throw new Error(`Unable to load jobs for Career Guide Role Family: ${error.message}`);
  if (!Array.isArray(data)) {
    throw new Error("Unable to load jobs for Career Guide Role Family: Supabase returned no list data.");
  }
  return (data as unknown as SupabaseJobRow[]).map(mapJob);
}

export type PublicJobSitemapEntry = {
  slug: string;
  updated_at: string | null;
  created_at: string | null;
};

/** Read only publicly eligible job URLs using the anon client and existing RLS. */
export async function fetchPublicJobSitemapEntries(): Promise<PublicJobSitemapEntry[]> {
  if (!supabase) return [];

  const pageSize = 500;
  const today = todayKolkata();
  const now = new Date().toISOString();
  const entries: PublicJobSitemapEntry[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("jobs")
      .select("id, slug, updated_at, created_at")
      .eq("publication_status", "published")
      .eq("verification_status", "verified")
      .or(`deadline.is.null,deadline.gte.${today}`)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(`Unable to load public job sitemap entries: ${error.message}`);

    const page = (data ?? []) as unknown as Array<{
      slug: string | null;
      updated_at: string | null;
      created_at: string | null;
    }>;
    entries.push(...page.flatMap((entry) => entry.slug ? [{
      slug: entry.slug,
      updated_at: entry.updated_at,
      created_at: entry.created_at,
    }] : []));

    if (page.length < pageSize) break;
  }

  return entries;
}

/** Fetch a single eligible public listing for the existing job detail route. */
export async function fetchPublicJobBySlug(slug: string): Promise<PublicListing | null> {
  if (!supabase) {
    throw new Error("Supabase public environment variables are not configured.");
  }

  const { data, error } = await supabase
    .from("jobs")
    .select(`
      id,
      role_family_id,
      slug,
      title,
      company_name,
      role_description,
      key_responsibilities,
      additional_qualifications,
      location,
      employment_type,
      eligibility,
      experience_required,
      target_batches,
      active_backlogs_allowed,
      academic_cutoff,
      skills,
      deadline,
      source_url,
      application_url,
      publication_status,
      verification_status,
      created_at,
      salary_min,
      salary_max,
      salary_currency,
      salary_disclosed,
      date_posted
    `)
    .eq("slug", slug)
    .eq("publication_status", "published")
    .eq("verification_status", "verified")
    .or(`deadline.is.null,deadline.gte.${todayKolkata()}`)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load public job: ${error.message}`);
  }
  return data ? mapJob(data as unknown as SupabaseJobRow) : null;
}
