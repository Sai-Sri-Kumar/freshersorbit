/**
 * app/admin/jobs/page.tsx
 *
 * FreshersOrbit Admin — All Jobs Management Page
 *
 * Implements server-side authentication, role authorization,
 * paginated Supabase database querying with search and filters,
 * and editorial management table.
 */

import Link from "next/link";
import { redirect } from "next/navigation";
import { createAppServerClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminJobsManager, AdminJobRecord } from "@/components/admin-jobs-manager";
import { AdminLogoutButton } from "@/components/admin-logout-button";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    pub_status?: string;
    verif_status?: string;
    emp_type?: string;
    sort?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 10;

export default async function AdminAllJobsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;

  const search = resolvedParams.search?.trim() || "";
  const pubStatus = resolvedParams.pub_status || "all";
  const verifStatus = resolvedParams.verif_status || "all";
  const empType = resolvedParams.emp_type || "all";
  const sort = resolvedParams.sort || "newest";
  const page = Math.max(1, parseInt(resolvedParams.page || "1", 10) || 1);

  // 1. Authenticated server client & authorization check
  const supabase = await createAppServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: adminRecord, error: adminError } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .single();

  if (adminError || !adminRecord) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <div className="max-w-md w-full rounded-xl border border-sand bg-white p-8 text-center shadow-card">
          <p className="font-serif text-2xl font-medium text-terracotta mb-2">
            403 – Access Forbidden
          </p>
          <p className="text-xs sm:text-sm text-charcoal-muted mb-6">
            Your account ({user.email}) does not have administrative privileges.
          </p>
          <AdminLogoutButton />
        </div>
      </section>
    );
  }

  // 2. Fetch overview counts across all records for header badges
  const { data: metricsData } = await supabase
    .from("jobs")
    .select("publication_status, verification_status, deadline, expires_at");

  const allRecords = metricsData || [];
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const totalMetric = allRecords.length;
  const publishedMetric = allRecords.filter(
    (j) => j.publication_status === "published"
  ).length;
  const unverifiedMetric = allRecords.filter(
    (j) => j.verification_status === "unverified"
  ).length;
  const draftMetric = allRecords.filter(
    (j) => j.publication_status === "draft"
  ).length;
  const closedMetric = allRecords.filter(
    (j) => j.publication_status === "closed"
  ).length;
  const expiredMetric = allRecords.filter((j) => {
    if (j.publication_status === "expired") return true;
    const isPastDeadline = j.deadline && j.deadline < todayStr;
    const isPastExpires = j.expires_at && new Date(j.expires_at) < now;
    return Boolean(isPastDeadline || isPastExpires);
  }).length;

  // 3. Build query with server-side filters & pagination
  let query = supabase
    .from("jobs")
    .select(
      "id, slug, title, company_name, location, employment_type, publication_status, verification_status, deadline, created_at, expires_at",
      { count: "exact" }
    );

  // Partial, case-insensitive text search on title or company
  if (search) {
    query = query.or(`title.ilike.%${search}%,company_name.ilike.%${search}%`);
  }

  // Publication status filter
  if (pubStatus !== "all") {
    query = query.eq("publication_status", pubStatus);
  }

  // Verification status filter
  if (verifStatus !== "all") {
    query = query.eq("verification_status", verifStatus);
  }

  // Employment type filter (matches either standardized snake_case or title case)
  if (empType !== "all") {
    const rawNormalized = empType.toLowerCase();
    if (rawNormalized === "full_time" || rawNormalized === "full-time") {
      query = query.in("employment_type", ["full_time", "Full-Time", "Full Time"]);
    } else if (rawNormalized === "part_time" || rawNormalized === "part-time") {
      query = query.in("employment_type", ["part_time", "Part-Time", "Part Time"]);
    } else if (rawNormalized === "internship") {
      query = query.in("employment_type", ["internship", "Internship"]);
    } else if (rawNormalized === "contract") {
      query = query.in("employment_type", ["contract", "Contract"]);
    } else if (rawNormalized === "graduate_trainee") {
      query = query.in("employment_type", ["graduate_trainee", "Graduate Trainee"]);
    } else {
      query = query.eq("employment_type", empType);
    }
  }

  // Sorting
  switch (sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "deadline_earliest":
      query = query
        .order("deadline", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
    case "deadline_latest":
      query = query
        .order("deadline", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  // Pagination range
  const fromIndex = (page - 1) * PAGE_SIZE;
  const toIndex = fromIndex + PAGE_SIZE - 1;
  query = query.range(fromIndex, toIndex);

  const { data: jobsData, count: filteredCount, error: fetchError } = await query;

  // Transform rows to AdminJobRecord
  const jobs: AdminJobRecord[] = (jobsData || []).map((row) => {
    const isPastDeadline = row.deadline && row.deadline < todayStr;
    const isPastExpires = row.expires_at && new Date(row.expires_at) < now;
    const isExpired = isPastDeadline || isPastExpires;

    const isPublic =
      row.publication_status === "published" &&
      row.verification_status === "verified" &&
      !isExpired;

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      company_name: row.company_name,
      location: row.location,
      employment_type: row.employment_type,
      publication_status: row.publication_status,
      verification_status: row.verification_status,
      deadline: row.deadline,
      created_at: row.created_at,
      is_public_preview_accessible: Boolean(isPublic),
    };
  });

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      {/* Sidebar Navigation */}
      <AdminSidebar userEmail={user.email} unverifiedCount={unverifiedMetric} />

      {/* Main Workspace (offset for fixed sidebar on lg) */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Status Header */}
        <header className="hidden lg:flex h-16 bg-white border-b border-sand px-8 items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <span className="text-[10px] uppercase tracking-wider px-2 py-1 rounded bg-sand-light text-charcoal font-semibold border border-sand">
              Editorial Admin Desk (IST)
            </span>
            <div className="flex items-center gap-2 pl-2">
              <span className="w-2 h-2 rounded-full bg-forest animate-pulse" />
              <span className="text-xs text-charcoal-muted">
                Environment:{" "}
                <strong className="font-semibold text-forest">Production Live</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right pr-4 border-r border-sand">
              <span className="block text-[10px] text-charcoal-muted uppercase tracking-wider font-semibold">
                Catalogue Size
              </span>
              <span className="text-xs text-charcoal font-bold">
                {totalMetric} Total Units
              </span>
            </div>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-sand bg-white text-xs font-semibold text-charcoal hover:border-charcoal hover:text-forest transition-colors shadow-subtle"
            >
              <span>Public Directory</span>
              <svg className="h-3.5 w-3.5 text-charcoal-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Top Title and Actions */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-sand">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-charcoal-muted font-bold mb-1">
                <span>Repository Master Desk</span>
                <span className="text-sand">•</span>
                <span>{totalMetric} Total Records</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-forest">
                All Job Records
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-muted mt-1 max-w-2xl">
                Manage, review and maintain all vacancies in the FreshersOrbit repository.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/admin/jobs/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-forest text-white hover:bg-forest-dark transition-colors text-xs font-semibold shadow-paper"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Create New Job</span>
              </Link>
            </div>
          </div>

          {/* Database Fetch Error Alert */}
          {fetchError && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-terracotta/30 bg-terracotta-soft p-4 text-xs sm:text-sm text-terracotta-dark"
            >
              <div className="flex items-center gap-2 font-semibold">
                <svg className="h-4 w-4 shrink-0 text-terracotta" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>Error Querying Repository</span>
              </div>
              <p className="mt-1 text-xs">{fetchError.message}</p>
            </div>
          )}

          {/* Jobs Management Interactive Client */}
          <AdminJobsManager
            initialJobs={jobs}
            totalCount={filteredCount ?? jobs.length}
            currentPage={page}
            pageSize={PAGE_SIZE}
            initialSearch={search}
            initialPubStatus={pubStatus}
            initialVerifStatus={verifStatus}
            initialEmpType={empType}
            initialSort={sort}
            metrics={{
              total: totalMetric,
              published: publishedMetric,
              needsVerification: unverifiedMetric,
              drafts: draftMetric,
              closed: closedMetric,
              expired: expiredMetric,
            }}
          />

          {/* Editorial Integrity Footer Note */}
          <div className="mt-8 p-4 rounded-xl bg-sand-light/50 border border-sand flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-charcoal-muted">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-forest shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>
                <strong>Editorial Rule:</strong> All published records undergo direct ATS validation before feed synchronization.
              </span>
            </div>
            <div className="text-[11px] font-mono">FreshersOrbit CMS • Repository Master</div>
          </div>
        </main>
      </div>
    </div>
  );
}

