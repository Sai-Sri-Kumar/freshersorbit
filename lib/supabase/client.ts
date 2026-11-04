// Reusable Supabase public client
import { createClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import { SampleListing } from "@/lib/sample-listings";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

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
 * Caller must handle the null case gracefully and fall back to sample data.
 */
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Fetch job listings from the public `jobs` table.
 * Returns an array matching the `SampleListing` shape.
 * Caller should treat an empty array as “no data” and may fallback.
 */

export async function fetchJobs(): Promise<SampleListing[]> {
  if (!supabase) {
    console.warn(
      "Supabase client not configured – falling back to sample data."
    );
    return [];
  }

  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("publication_status", "published")
    .eq("verification_status", "verified")
    .or(`deadline.is.null,deadline.gte.${new Date().toISOString().slice(0, 10)}`)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Supabase fetch error:", error);
    return [];
  }

  type SupabaseJobRow = {
    id: string;
    slug: string;
    title: string;
    company_name: string;
    description: string | null;
    location: string | null;
    employment_type: SampleListing["employmentType"];
    eligibility: string | null;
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
    expires_at: string | null;
  };

  const rows = (data ?? []) as unknown as SupabaseJobRow[];

  return rows.map((row): SampleListing => ({
    id: row.id,
    slug: row.slug,
    company: row.company_name,
    initial: row.company_name.charAt(0).toUpperCase(),
    location: row.location ?? "Location not specified",
    city: "remote",
    employmentType: row.employment_type,
    category: "generic" as SampleListing["category"],
    batch: [],
    title: row.title,
    eligibility: row.eligibility ?? "See official job posting",
    educationCutoff: undefined,
    backlogsAllowed: undefined,
    compensationLabel: row.salary_disclosed
      ? "Salary"
      : "Not disclosed",
    compensationValue:
      row.salary_disclosed &&
        row.salary_min != null &&
        row.salary_max != null
        ? `${row.salary_currency ?? "INR"} ${row.salary_min}–${row.salary_max}`
        : "Not disclosed",
    compensationDetails: undefined,
    deadline: row.deadline ?? undefined,
    source: row.source_url ?? "",
    reviewDate: row.created_at,
    badge: row.verification_status,
    tags: [],
    skills: row.skills ?? [],
    description: row.description ?? "",
    responsibilities: [],
    selectionProcess: [],
    officialApplicationUrl: row.application_url || null,
    isOpen: row.publication_status === "published",
    isVerified: row.verification_status === "verified",
    isIllustrative: false,
    highlighted: false,
  }));
}
