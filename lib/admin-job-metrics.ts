import type { createAppServerClient } from "@/lib/supabase/server";
import { todayKolkata } from "@/lib/helpers/date";

type SupabaseClient = Awaited<ReturnType<typeof createAppServerClient>>;

export interface AdminJobSummary {
  id: string;
  slug: string;
  title: string;
  company_name: string;
  location: string | null;
  employment_type: string;
  publication_status: string;
  verification_status: string;
  deadline: string | null;
  expires_at: string | null;
  created_at: string;
}

interface CountResult {
  count: number | null;
  error: { message: string } | null;
}

interface RowsResult<T> {
  data: T[] | null;
  error: { message: string } | null;
}

interface MetricValue {
  value: number | null;
  error: string | null;
}

interface RowsValue<T> {
  value: T[];
  error: string | null;
}

export interface AdminDashboardData {
  metrics: {
    total: number | null;
    published: number | null;
    drafts: number | null;
    unverified: number | null;
    expired: number | null;
  };
  recentJobs: AdminJobSummary[];
  attentionJobs: AdminJobSummary[];
  errors: string[];
}

export interface AdminJobsMetrics {
  total: number | null;
  published: number | null;
  unverified: number | null;
  drafts: number | null;
  closed: number | null;
  expired: number | null;
  errors: string[];
}

async function readCount(
  label: string,
  query: PromiseLike<CountResult>,
): Promise<MetricValue> {
  try {
    const { count, error } = await query;
    if (error) return { value: null, error: `${label}: ${error.message}` };
    if (count === null) return { value: null, error: `${label}: Supabase returned no exact count.` };
    return { value: count, error: null };
  } catch (error) {
    return {
      value: null,
      error: `${label}: ${error instanceof Error ? error.message : "Query failed."}`,
    };
  }
}

async function readRows<T>(
  label: string,
  query: PromiseLike<RowsResult<T>>,
): Promise<RowsValue<T>> {
  try {
    const { data, error } = await query;
    if (error) return { value: [], error: `${label}: ${error.message}` };
    return { value: data ?? [], error: null };
  } catch (error) {
    return {
      value: [],
      error: `${label}: ${error instanceof Error ? error.message : "Query failed."}`,
    };
  }
}

function dateAfterKolkataDays(now: Date, days: number): string {
  const [year, month, day] = todayKolkata(now).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function expiryFilter(now: Date, expiryOperator: "lt" | "lte" = "lte"): string {
  return `deadline.lt.${todayKolkata(now)},expires_at.${expiryOperator}.${now.toISOString()}`;
}

export async function fetchAdminDashboardData(
  supabase: SupabaseClient,
  now = new Date(),
): Promise<AdminDashboardData> {
  const exactCount = { count: "exact" as const, head: true as const };
  const columns = "id, slug, title, company_name, location, employment_type, publication_status, verification_status, deadline, expires_at, created_at";
  const today = todayKolkata(now);
  const twoDaysFromToday = dateAfterKolkataDays(now, 2);

  const [total, published, drafts, unverified, expired, recent, attention] = await Promise.all([
    readCount("Total jobs", supabase.from("jobs").select("id", exactCount)),
    readCount("Published jobs", supabase.from("jobs").select("id", exactCount).eq("publication_status", "published")),
    readCount("Draft jobs", supabase.from("jobs").select("id", exactCount).eq("publication_status", "draft")),
    readCount("Unverified jobs", supabase.from("jobs").select("id", exactCount).eq("verification_status", "unverified")),
    readCount("Expired jobs", supabase.from("jobs").select("id", exactCount).or(expiryFilter(now))),
    readRows<AdminJobSummary>(
      "Recent jobs",
      supabase.from("jobs").select(columns).order("created_at", { ascending: false }).order("id", { ascending: true }).limit(6),
    ),
    readRows<AdminJobSummary>(
      "Priority jobs",
      supabase.from("jobs").select(columns)
        .or(`verification_status.eq.unverified,and(deadline.gte.${today},deadline.lte.${twoDaysFromToday})`)
        .order("created_at", { ascending: false }).order("id", { ascending: true }).limit(3),
    ),
  ]);

  return {
    metrics: {
      total: total.value,
      published: published.value,
      drafts: drafts.value,
      unverified: unverified.value,
      expired: expired.value,
    },
    recentJobs: recent.value,
    attentionJobs: attention.value,
    errors: [total, published, drafts, unverified, expired, recent, attention]
      .flatMap((result) => result.error ? [result.error] : []),
  };
}

export async function fetchAdminJobsMetrics(
  supabase: SupabaseClient,
  now = new Date(),
): Promise<AdminJobsMetrics> {
  const exactCount = { count: "exact" as const, head: true as const };
  // Preserve this page's strict expires_at boundary while using the shared IST date rule.
  const expiredFilter = `publication_status.eq.expired,${expiryFilter(now, "lt")}`;

  const [total, published, unverified, drafts, closed, expired] = await Promise.all([
    readCount("Total jobs", supabase.from("jobs").select("id", exactCount)),
    readCount("Published jobs", supabase.from("jobs").select("id", exactCount).eq("publication_status", "published")),
    readCount("Unverified jobs", supabase.from("jobs").select("id", exactCount).eq("verification_status", "unverified")),
    readCount("Draft jobs", supabase.from("jobs").select("id", exactCount).eq("publication_status", "draft")),
    readCount("Closed jobs", supabase.from("jobs").select("id", exactCount).eq("publication_status", "closed")),
    readCount("Expired jobs", supabase.from("jobs").select("id", exactCount).or(expiredFilter)),
  ]);

  return {
    total: total.value,
    published: published.value,
    unverified: unverified.value,
    drafts: drafts.value,
    closed: closed.value,
    expired: expired.value,
    errors: [total, published, unverified, drafts, closed, expired]
      .flatMap((result) => result.error ? [result.error] : []),
  };
}
