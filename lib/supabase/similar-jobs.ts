import "server-only";
import { todayKolkata } from "@/lib/helpers/date";
import { rankSimilarCandidates, type SimilarityCandidate, type SimilaritySort } from "@/lib/job-similarity";
import { PUBLIC_JOBS_PAGE_SIZE, type PublicListing } from "@/lib/public-listings";
import {
  applyDiscoveryFilters,
  applySort,
  createPublicJobsQuery,
  mapJob,
  SIMILAR_CANDIDATE_COLUMNS,
  supabase,
  type JobDiscoveryFilters,
  type PublicJobsPage,
  type SupabaseJobRow,
} from "@/lib/supabase/client";

export type SimilaritySource = Pick<PublicListing, "id" | "slug" | "title" | "skills"> & {
  roleFamilyId?: string | null;
};

export const SIMILAR_CANDIDATE_BATCH_SIZE = 200;

type SimilarityCandidateRow = SimilarityCandidate & Pick<
  SupabaseJobRow,
  | "slug"
  | "company_name"
  | "location"
  | "employment_type"
  | "eligibility"
  | "source_url"
  | "application_url"
  | "publication_status"
  | "verification_status"
 > & Pick<
  SupabaseJobRow,
  "salary_max" | "salary_currency"
> & { role_family_id: string | null };

type PublicEligibilityContext = { today: string; now: string };

async function fetchSimilaritySource(
  slug: string,
  eligibility: PublicEligibilityContext,
): Promise<SimilaritySource | null> {
  if (!supabase) throw new Error("Supabase public environment variables are not configured.");
  const { data, error } = await supabase
    .from("jobs")
    .select("id, slug, title, skills, role_family_id")
    .eq("slug", slug)
    .eq("publication_status", "published")
    .eq("verification_status", "verified")
    .or(`deadline.is.null,deadline.gte.${eligibility.today}`)
    .or(`expires_at.is.null,expires_at.gt.${eligibility.now}`)
    .maybeSingle();

  if (error) throw new Error(`Unable to load similar-job source: ${error.message}`);
  return data ? {
    id: data.id,
    slug: data.slug,
    title: data.title,
    skills: data.skills ?? [],
    roleFamilyId: data.role_family_id ?? null,
  } : null;
}

export async function fetchPublicJobSimilaritySourceBySlug(slug: string): Promise<SimilaritySource | null> {
  return fetchSimilaritySource(slug, { today: todayKolkata(), now: new Date().toISOString() });
}

function mapSimilarityCandidate(row: SimilarityCandidateRow): PublicListing {
  return mapJob({
    ...row,
    role_description: null,
    key_responsibilities: null,
    additional_qualifications: null,
    date_posted: null,
    published_at: null,
    expires_at: null,
  } as SupabaseJobRow);
}

async function fetchRankedSimilarPage(
  source: SimilaritySource,
  filters: JobDiscoveryFilters,
  offset: number,
  pageSize: number,
  eligibility: PublicEligibilityContext,
): Promise<PublicJobsPage> {
  const sourceQueryFilters = { ...filters, recommendationSourceSlug: undefined };
  const rows = new Map<string, SimilarityCandidateRow>();
  let matchingCount: number | null = null;

  for (let from = 0; matchingCount === null || from < matchingCount; from += SIMILAR_CANDIDATE_BATCH_SIZE) {
    const baseQuery = createPublicJobsQuery(SIMILAR_CANDIDATE_COLUMNS, eligibility);
    // Existing assignments remain eligible even when their family is inactive.
    const candidateQuery = source.roleFamilyId
      ? baseQuery.eq("role_family_id", source.roleFamilyId)
      : baseQuery;
    const query = applySort(
      applyDiscoveryFilters(
        candidateQuery as never,
        sourceQueryFilters,
      ).neq("id", source.id),
      "newest",
    );
    const { data, count, error } = await query.range(from, from + SIMILAR_CANDIDATE_BATCH_SIZE - 1);
    if (error) throw new Error(`Unable to load similar public jobs: ${error.message}`);
    if (count === null) throw new Error("Unable to count similar public jobs.");
    matchingCount = count;
    for (const candidate of (data ?? []) as unknown as SimilarityCandidateRow[]) {
      if (candidate.id !== source.id && !rows.has(candidate.id)) rows.set(candidate.id, candidate);
    }
  }

  const ranked = rankSimilarCandidates(
    {
      id: source.id,
      title: source.title,
      skills: source.skills ?? [],
      role_family_id: source.roleFamilyId ?? null,
    },
    [...rows.values()].map((row) => ({ ...row, role_family_id: row.role_family_id ?? null })),
    filters.sortBy as SimilaritySort,
  );
  const start = Math.max(0, Math.floor(offset));
  const size = Math.min(100, Math.max(1, Math.floor(pageSize)));
  return {
    jobs: ranked.slice(start, start + size).map((row) => mapSimilarityCandidate(row)),
    count: ranked.length,
  };
}

/** Return ranked matches relative to an eligible source job, sharing the route's scoring path. */
export async function fetchSimilarJobsForSourcePage(
  source: SimilaritySource,
  offset: number,
  pageSize = PUBLIC_JOBS_PAGE_SIZE,
  filters?: Partial<JobDiscoveryFilters>,
): Promise<PublicJobsPage> {
  const eligibility = { today: todayKolkata(), now: new Date().toISOString() };
  return fetchRankedSimilarPage({ ...source, skills: source.skills ?? [], roleFamilyId: source.roleFamilyId ?? null }, {
    searchQuery: "",
    locationFilter: "all",
    employmentTypeFilter: "all",
    activeFilter: "All Roles",
    sortBy: "relevance",
    ...filters,
  } as JobDiscoveryFilters, offset, pageSize, eligibility);
}

/** Resolve source through public eligibility before loading the full ranked candidate set. */
export async function fetchSimilarJobsForSourceSlugPage(
  sourceSlug: string,
  filters: JobDiscoveryFilters,
  offset: number,
  pageSize = PUBLIC_JOBS_PAGE_SIZE,
): Promise<PublicJobsPage | null> {
  const eligibility = { today: todayKolkata(), now: new Date().toISOString() };
  const source = await fetchSimilaritySource(sourceSlug, eligibility);
  if (!source) return null;
  return fetchRankedSimilarPage(source, filters, offset, pageSize, eligibility);
}
