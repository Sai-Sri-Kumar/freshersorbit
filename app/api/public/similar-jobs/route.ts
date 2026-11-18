import type { NextRequest } from "next/server";
import { getRoleFamily } from "@/lib/role-matching";
import { fetchSimilarJobsForSourceSlugPage } from "@/lib/supabase/similar-jobs";
import type { JobDiscoveryFilters } from "@/lib/supabase/client";
import type { PublicListing } from "@/lib/public-listings";

export const dynamic = "force-dynamic";

const EMPLOYMENT_TYPES = new Set<PublicListing["employmentType"]>([
  "Full-Time",
  "Part-Time",
  "Internship",
  "Contract",
  "Graduate Trainee",
  "Off-Campus Drive",
]);
const ACTIVE_FILTERS = new Set(["All Roles", "IT & Software", "Graduate Internships", "Remote Entry"]);
const SORTS = new Set(["relevance", "newest", "deadline", "ctc"]);

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const sourceSlug = params.get("job")?.trim() ?? "";
  const rawOffset = params.get("offset") ?? "0";
  const offset = Number(rawOffset);

  if (!sourceSlug || sourceSlug.length > 200 || !/^[a-zA-Z0-9-]+$/.test(sourceSlug)) {
    return errorResponse("A valid public job slug is required.", 400);
  }
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return errorResponse("Offset must be a non-negative integer.", 400);
  }

  const rawEmploymentType = params.get("employment_type") ?? "all";
  const employmentTypeFilter = rawEmploymentType === "all" || !EMPLOYMENT_TYPES.has(rawEmploymentType as PublicListing["employmentType"])
    ? "all"
    : rawEmploymentType as PublicListing["employmentType"];
  const rawActiveFilter = params.get("category") ?? "All Roles";
  const activeFilter = ACTIVE_FILTERS.has(rawActiveFilter) ? rawActiveFilter : "All Roles";
  const rawSort = params.get("sort") ?? "relevance";
  const sortBy = SORTS.has(rawSort) ? rawSort : "relevance";
  const roleFamilyId = getRoleFamily(params.get("role"))?.id ?? null;
  const locationFilter = (params.get("location") ?? "all").trim().toLowerCase() || "all";

  const filters: JobDiscoveryFilters = {
    searchQuery: params.get("q") ?? "",
    locationFilter,
    employmentTypeFilter,
    activeFilter,
    sortBy,
    roleFamilyId,
    recommendationSourceSlug: sourceSlug,
  };

  try {
    const page = await fetchSimilarJobsForSourceSlugPage(sourceSlug, filters, offset);
    if (!page) return errorResponse("Source listing is no longer publicly available.", 404);
    return Response.json(page, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return errorResponse("Similar jobs are temporarily unavailable.", 500);
  }
}
