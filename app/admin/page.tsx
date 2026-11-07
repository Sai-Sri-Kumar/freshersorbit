/**
 * app/admin/page.tsx
 *
 * FreshersOrbit Admin Dashboard Overview
 *
 * Implements editorial CMS overview with real Supabase data metrics,
 * recent jobs list, responsive sidebar layout, and quick action flows.
 */

import Link from "next/link";
import { redirect } from "next/navigation";
import { createAppServerClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminLogoutButton } from "@/components/admin-logout-button";

export const dynamic = "force-dynamic";

interface JobRecord {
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

export default async function AdminDashboardOverviewPage() {
  // 1. Verify session & admin role on the server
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

  // 2. Fetch jobs data for statistics & recent list
  let fetchError: string | null = null;
  let allJobs: JobRecord[] = [];

  const { data, error } = await supabase
    .from("jobs")
    .select(
      "id, slug, title, company_name, location, employment_type, publication_status, verification_status, deadline, expires_at, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    fetchError = error.message;
  } else {
    allJobs = (data as JobRecord[]) || [];
  }

  // 3. Compute statistics accurately from real records
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const totalJobs = allJobs.length;
  const publishedJobs = allJobs.filter(
    (j) => j.publication_status === "published"
  ).length;
  const draftJobs = allJobs.filter(
    (j) => j.publication_status === "draft"
  ).length;
  const unverifiedJobs = allJobs.filter(
    (j) => j.verification_status === "unverified"
  ).length;
  const expiredJobs = allJobs.filter((j) => {
    const isPastDeadline = j.deadline && j.deadline < todayStr;
    const isPastExpires = j.expires_at && new Date(j.expires_at) < now;
    return isPastDeadline || isPastExpires;
  }).length;

  const recentJobs = allJobs.slice(0, 6);

  // High priority items (unverified or expiring soon)
  const attentionJobs = allJobs.filter((j) => {
    const isUnverified = j.verification_status === "unverified";
    const isExpiringSoon =
      j.deadline &&
      j.deadline >= todayStr &&
      new Date(j.deadline).getTime() - now.getTime() < 48 * 60 * 60 * 1000;
    return isUnverified || isExpiringSoon;
  }).slice(0, 3);

  // Formatted date for header (e.g., 26 October 2026 (IST))
  const formattedToday = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(now);

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      {/* Sidebar Navigation (Desktop Fixed & Mobile Drawer) */}
      <AdminSidebar userEmail={user.email} unverifiedCount={unverifiedJobs} />

      {/* Main Content Pane (Shifted right by 16rem / 64 on desktop) */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Operational Status Header (Desktop) */}
        <header className="hidden lg:flex h-16 bg-white border-b border-sand px-8 items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <span className="text-[10px] uppercase tracking-wider px-2 py-1 rounded bg-sand-light text-charcoal font-semibold border border-sand">
              Editorial Admin Desk (IST)
            </span>
            <div className="flex items-center gap-2 pl-2">
              <span className="w-2 h-2 rounded-full bg-forest animate-pulse" />
              <span className="text-xs text-charcoal-muted">
                Environment:{" "}
                <strong className="font-semibold text-forest">
                  Production Live
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right pr-4 border-r border-sand">
              <span className="block text-[10px] text-charcoal-muted uppercase tracking-wider font-semibold">
                Total Live Postings
              </span>
              <span className="text-xs text-charcoal font-bold">
                {publishedJobs} Published
              </span>
            </div>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-sand bg-white text-xs font-semibold text-charcoal hover:border-charcoal hover:text-forest transition-colors shadow-subtle"
            >
              <span>View Public Portal</span>
              <svg className="h-3.5 w-3.5 text-charcoal-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>
          </div>
        </header>

        {/* Dashboard Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Error Banner if Supabase fetch failed */}
          {fetchError && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-terracotta/30 bg-terracotta-soft p-4 text-xs sm:text-sm text-terracotta-dark"
            >
              <div className="flex items-center gap-2 font-semibold">
                <svg className="h-4 w-4 shrink-0 text-terracotta" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>Database Connection Warning</span>
              </div>
              <p className="mt-1 text-xs">
                Could not retrieve real-time job counts: {fetchError}. Ensure you are signed in with an authorized admin account.
              </p>
            </div>
          )}

          {/* Top Title & Operational Dispatch Bar */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-sand">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-charcoal-muted font-bold mb-1">
                <span>Operational Dispatch</span>
                <span className="text-sand">•</span>
                <span className="text-forest font-semibold">{formattedToday} (IST)</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-forest">
                Editorial Desk Overview
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-muted mt-1 max-w-2xl">
                Daily management, publishing pipeline, and verification health for Indian fresher IT opportunities.
              </p>
            </div>

            {/* Quick Action Ribbon Buttons */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <Link
                href="/admin/verification-queue"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white border border-sand hover:border-charcoal hover:bg-sand-light transition-colors text-xs font-semibold text-charcoal shadow-subtle"
              >
                <svg className="h-4 w-4 text-terracotta" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>Verification Queue</span>
                {unverifiedJobs > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-terracotta-soft text-terracotta-dark font-bold text-[10px]">
                    {unverifiedJobs}
                  </span>
                )}
              </Link>

              <Link
                href="/admin/jobs/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-forest text-white hover:bg-forest-dark transition-colors text-xs font-semibold shadow-paper"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Create Job</span>
              </Link>
            </div>
          </div>

          {/* 5-Card Key Metric Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            {/* Card 1: Total Jobs */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-sand hover:border-charcoal transition-all shadow-card flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[11px] uppercase tracking-wider text-charcoal-muted font-semibold">
                  Total Repository
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-sand-light border border-sand" />
              </div>
              <div className="mt-4">
                <div className="font-serif text-3xl font-medium text-forest tracking-tight">
                  {totalJobs}
                </div>
                <p className="text-[11px] text-charcoal-muted mt-1">
                  All recorded vacancies
                </p>
              </div>
            </div>

            {/* Card 2: Published Jobs */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-sand hover:border-charcoal transition-all shadow-card flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[11px] uppercase tracking-wider text-charcoal-muted font-semibold">
                  Published Jobs
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-sage ring-2 ring-sage/20" />
              </div>
              <div className="mt-4">
                <div className="font-serif text-3xl font-medium text-forest tracking-tight">
                  {publishedJobs}
                </div>
                <p className="text-[11px] text-sage font-medium mt-1 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                  <span>Public &amp; search indexed</span>
                </p>
              </div>
            </div>

            {/* Card 3: Active Drafts */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-sand hover:border-charcoal transition-all shadow-card flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[11px] uppercase tracking-wider text-charcoal-muted font-semibold">
                  Active Drafts
                </span>
                <svg className="h-4 w-4 text-charcoal-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <div className="mt-4">
                <div className="font-serif text-3xl font-medium text-charcoal tracking-tight">
                  {draftJobs}
                </div>
                <p className="text-[11px] text-charcoal-muted mt-1">
                  Awaiting review or dispatch
                </p>
              </div>
            </div>

            {/* Card 4: Needs Verification (Alert) */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-terracotta/40 hover:border-terracotta transition-all shadow-card flex flex-col justify-between relative overflow-hidden">
              <div className="flex items-start justify-between">
                <span className="text-[11px] uppercase tracking-wider text-terracotta-dark font-bold">
                  Needs Verification
                </span>
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-terracotta-soft text-terracotta-dark font-bold tracking-wider">
                  Action
                </span>
              </div>
              <div className="mt-4">
                <div className="font-serif text-3xl font-medium text-terracotta tracking-tight">
                  {unverifiedJobs}
                </div>
                <p className="text-[11px] text-terracotta-dark font-medium mt-1">
                  Source verification required
                </p>
              </div>
            </div>

            {/* Card 5: Expired / Closed */}
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-sand hover:border-charcoal transition-all shadow-card flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-[11px] uppercase tracking-wider text-charcoal-muted font-semibold">
                  Expired / Closed
                </span>
                <svg className="h-4 w-4 text-charcoal-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="mt-4">
                <div className="font-serif text-3xl font-medium text-charcoal-muted tracking-tight">
                  {expiredJobs}
                </div>
                <p className="text-[11px] text-charcoal-muted mt-1">
                  Past deadline or expires_at
                </p>
              </div>
            </div>
          </div>

          {/* Main 2-Column Split: 8 cols Attention & Recents, 4 cols Editorial Policy & Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Left 8 Cols */}
            <div className="lg:col-span-8 flex flex-col gap-8">
              {/* Prioritized Attention Queue (if items exist) */}
              {attentionJobs.length > 0 && (
                <section>
                  <div className="flex items-baseline justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-terracotta" />
                        <h2 className="font-serif text-xl font-medium text-forest tracking-tight">
                          Prioritized Verification Queue
                        </h2>
                      </div>
                      <p className="text-xs text-charcoal-muted mt-0.5">
                        Items requiring verification or nearing registration deadlines.
                      </p>
                    </div>
                    <span className="text-[11px] uppercase tracking-wider text-charcoal-muted font-semibold">
                      {attentionJobs.length} Priority
                    </span>
                  </div>

                  <div className="flex flex-col gap-3">
                    {attentionJobs.map((job) => (
                      <div
                        key={job.id}
                        className="bg-white border border-sand rounded-xl p-4 sm:p-5 transition-all hover:border-charcoal hover:shadow-paper"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2">
                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] text-charcoal-muted uppercase tracking-wider font-semibold">
                              <span>{job.company_name}</span>
                              {job.location && (
                                <>
                                  <span>•</span>
                                  <span>{job.location}</span>
                                </>
                              )}
                            </div>
                            <h3 className="text-sm sm:text-base font-semibold text-charcoal mt-0.5">
                              {job.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2 self-start">
                            {job.verification_status === "unverified" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-terracotta-soft text-terracotta-dark text-[10px] font-bold uppercase tracking-wider">
                                Unverified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sage-soft text-sage text-[10px] font-bold uppercase tracking-wider">
                                Verified
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand/60 text-xs text-charcoal-muted">
                          <div className="flex items-center gap-3">
                            <span>Type: {job.employment_type}</span>
                            {job.deadline && (
                              <span>Deadline: {job.deadline}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/jobs/${job.slug}`}
                              target="_blank"
                              className="px-2.5 py-1 rounded border border-sand bg-sand-light hover:bg-white text-xs font-semibold text-charcoal transition-colors"
                            >
                              Public View
                            </Link>
                            <Link
                              href="/admin/jobs"
                              className="px-2.5 py-1 rounded bg-forest text-white hover:bg-forest-dark text-xs font-semibold transition-colors shadow-subtle"
                            >
                              Manage
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Recently Created Jobs Ledger Table */}
              <section className="bg-white border border-sand rounded-xl p-5 sm:p-6 shadow-card">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5 pb-3 border-b border-sand">
                  <div>
                    <h2 className="font-serif text-xl font-medium text-forest tracking-tight">
                      Recent Job Records
                    </h2>
                    <p className="text-xs text-charcoal-muted mt-0.5">
                      Most recently created vacancies in the central repository.
                    </p>
                  </div>
                  <Link
                    href="/admin/jobs"
                    className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                  >
                    <span>Full Job Ledger ({totalJobs})</span>
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>

                {recentJobs.length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-sand rounded-lg text-charcoal-muted text-xs">
                    No jobs recorded yet. Use the button below to add your first listing dispatch.
                    <div className="mt-3">
                      <Link
                        href="/admin/jobs/create"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-forest text-white text-xs font-medium"
                      >
                        Create First Job
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-sand text-charcoal-muted uppercase tracking-wider text-[10px]">
                          <th className="py-2.5 px-3 font-semibold">Entity &amp; Role Title</th>
                          <th className="py-2.5 px-3 font-semibold">Status</th>
                          <th className="py-2.5 px-3 font-semibold">Audit</th>
                          <th className="py-2.5 px-3 font-semibold">Created</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand/50">
                        {recentJobs.map((job) => (
                          <tr key={job.id} className="hover:bg-sand-light/40 transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-semibold text-charcoal text-xs sm:text-sm leading-tight">
                                {job.company_name}
                              </div>
                              <div className="text-charcoal-muted text-[11px] truncate max-w-xs">
                                {job.title}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  job.publication_status === "published"
                                    ? "bg-sage-light text-sage border border-sage/20"
                                    : "bg-sand-light text-charcoal-muted border border-sand"
                                }`}
                              >
                                {job.publication_status}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  job.verification_status === "verified"
                                    ? "text-sage"
                                    : "text-terracotta"
                                }`}
                              >
                                {job.verification_status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-charcoal-muted whitespace-nowrap text-[11px]">
                              {new Date(job.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <Link
                                href={`/jobs/${job.slug}`}
                                target="_blank"
                                className="text-forest hover:underline font-medium inline-flex items-center gap-1 text-xs"
                              >
                                <span>Preview</span>
                                <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* Right 4 Cols: Operational Stats & Integrity Guidelines */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* Quick Actions Panel */}
              <div className="bg-white border border-sand rounded-xl p-5 sm:p-6 shadow-card">
                <h3 className="font-serif text-lg font-medium text-forest mb-3">
                  Quick Actions
                </h3>
                <div className="flex flex-col gap-2">
                  <Link
                    href="/admin/jobs/create"
                    className="flex items-center justify-between p-3 rounded-lg border border-sand bg-sand-light/40 hover:bg-white hover:border-forest transition-all group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-forest text-white flex items-center justify-center">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-semibold text-charcoal group-hover:text-forest transition-colors">
                          Create New Job
                        </p>
                        <p className="text-[11px] text-charcoal-muted">
                          Add fresh vacancy dispatch
                        </p>
                      </div>
                    </div>
                    <span className="text-charcoal-muted group-hover:text-forest text-sm">→</span>
                  </Link>

                  <Link
                    href="/admin/jobs"
                    className="flex items-center justify-between p-3 rounded-lg border border-sand bg-sand-light/40 hover:bg-white hover:border-forest transition-all group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-white border border-sand text-charcoal flex items-center justify-center">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                        </svg>
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-semibold text-charcoal group-hover:text-forest transition-colors">
                          View All Jobs
                        </p>
                        <p className="text-[11px] text-charcoal-muted">
                          Browse &amp; filter {totalJobs} records
                        </p>
                      </div>
                    </div>
                    <span className="text-charcoal-muted group-hover:text-forest text-sm">→</span>
                  </Link>

                  <Link
                    href="/admin/verification-queue"
                    className="flex items-center justify-between p-3 rounded-lg border border-sand bg-sand-light/40 hover:bg-white hover:border-forest transition-all group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-terracotta-soft text-terracotta-dark flex items-center justify-center">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-semibold text-charcoal group-hover:text-forest transition-colors">
                          Review Verification Queue
                        </p>
                        <p className="text-[11px] text-charcoal-muted">
                          {unverifiedJobs} pending audits
                        </p>
                      </div>
                    </div>
                    <span className="text-charcoal-muted group-hover:text-forest text-sm">→</span>
                  </Link>
                </div>
              </div>

              {/* Editorial Desk Protocol Specifications */}
              <div className="bg-white border border-sand rounded-xl p-5 sm:p-6 shadow-card">
                <div className="flex items-center justify-between pb-3 border-b border-sand mb-4">
                  <h3 className="font-serif text-lg font-medium text-forest">
                    Editorial Protocol
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sand-light text-charcoal-muted border border-sand">
                    Manual Ops
                  </span>
                </div>

                <dl className="flex flex-col gap-3 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-sand/40">
                    <dt className="text-charcoal-muted">Target Batch Focus</dt>
                    <dd className="font-semibold text-forest px-2 py-0.5 rounded bg-sand-light">
                      2026, 2027 Batches
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-sand/40">
                    <dt className="text-charcoal-muted">Verification Cadence</dt>
                    <dd className="font-semibold text-charcoal">Weekly Audit</dd>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-sand/40">
                    <dt className="text-charcoal-muted">Security Policy</dt>
                    <dd className="font-semibold text-forest">RLS Guarded</dd>
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <dt className="text-charcoal-muted font-medium">Verification Standard</dt>
                    <dd className="text-charcoal text-[11px] leading-relaxed">
                      All published records must link directly to primary employer ATS domains (e.g. Workday, Taleo, Greenhouse, Lever) without third-party affiliate wrapping.
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Account Card & Direct Sign Out */}
              <div className="bg-sand-light/50 border border-sand rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-forest text-white flex items-center justify-center font-bold text-xs">
                    {user.email ? user.email.charAt(0).toUpperCase() : "A"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-charcoal truncate" title={user.email}>
                      {user.email}
                    </p>
                    <p className="text-[10px] text-sage font-medium">
                      Active Administrator Session
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-sand/60 flex items-center justify-between">
                  <span className="text-[11px] text-charcoal-muted">End session</span>
                  <AdminLogoutButton variant="compact" />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
