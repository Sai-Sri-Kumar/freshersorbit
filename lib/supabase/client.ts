// Reusable Supabase public client
import { createClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import { PublicListing } from "@/lib/public-listings";
import { formatKolkataDateTime, todayKolkata } from "@/lib/helpers/date";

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
 */
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Fetch job listings from the public `jobs` table.
 * Returns published, verified listings that are still within their dates.
 */

export async function fetchJobs(): Promise<PublicListing[]> {
  if (!supabase) {
    throw new Error("Supabase public environment variables are not configured.");
  }

  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("publication_status", "published")
    .eq("verification_status", "verified")
    .or(`deadline.is.null,deadline.gte.${todayKolkata()}`)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load public jobs: ${error.message}`);
  }

  type SupabaseJobRow = {
    id: string;
    slug: string;
    title: string;
    company_name: string;
    description: string | null;
    location: string | null;
    employment_type: PublicListing["employmentType"];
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

  const rows = (data ?? []) as unknown as SupabaseJobRow[];

  return rows.map((row): PublicListing => ({
    id: row.id,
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
    reviewDate: formatKolkataDateTime(row.created_at),
    badge: row.verification_status,
    tags: row.skills ?? [],
    skills: row.skills ?? [],
    description: row.description ?? "The employer did not provide a detailed description for this opportunity.",
    responsibilities: [],
    selectionProcess: [],
    officialApplicationUrl: row.application_url || null,
    isOpen: row.publication_status === "published",
    isVerified: row.verification_status === "verified",
    isIllustrative: false,
    highlighted: false,
  }));
}
