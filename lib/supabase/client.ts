// Reusable Supabase public client
import { createClient } from "@supabase/supabase-js";
import { SampleListing } from "@/lib/sample-listings";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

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
    console.warn("Supabase client not configured – falling back to sample data.");
    return [];
  }
  const { data, error } = await supabase.from("jobs").select("*");
  if (error) {
    console.error("Supabase fetch error:", error);
    return [];
  }
  // Define the expected row shape from Supabase
  type SupabaseJobRow = {
    id: string;
    slug: string;
    company: string;
    initial: string;
    location: string;
    city: string;
    employment_type: string;
    category: string;
    batch: string[];
    title: string;
    eligibility: string;
    education_cutoff: string;
    backlogs_allowed: boolean;
    compensation_label: string;
    compensation_value: string;
    compensation_details: string;
    deadline: string;
    source: string;
    review_date: string;
    badge: string;
    tags: string[];
    skills: string[];
    description: string;
    responsibilities: string;
    selection_process: string;
    official_application_url: string;
    is_open: boolean;
    is_verified: boolean;
    is_illustrative: boolean;
    highlighted: boolean;
  };
  // Map DB columns to SampleListing fields – adjust names if schema differs.
  return (data ?? []).map((row: SupabaseJobRow) => ({
    id: row.id,
    slug: row.slug,
    company: row.company_name, // corrected field
    initial: row.company_name?.charAt(0).toUpperCase() ?? '',
    location: row.location ?? '',
    city: row.location ?? '', // fallback to location as city
    employmentType: row.employment_type,
    category: 'generic' as SampleListing['category'], // default category
    batch: [],
    title: row.title,
    eligibility: row.eligibility ?? '',
    educationCutoff: undefined,
    backlogsAllowed: undefined,
    compensationLabel: undefined,
    compensationValue: undefined,
    compensationDetails: undefined,
    deadline: row.deadline,
    source: row.source_url,
    reviewDate: row.created_at,
    badge: row.publication_status,
    tags: [],
    skills: row.skills ?? [],
    description: row.description ?? '',
    responsibilities: [],
    selectionProcess: [],
    officialApplicationUrl: row.application_url || null,
    isOpen: row.publication_status === 'published',
    isVerified: row.verification_status === 'verified',
    isIllustrative: false,
    highlighted: false,
  })) as SampleListing[];
}
