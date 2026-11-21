"use client";

import { useEffect, useState, useTransition, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

// Format raw database employment_type string into human-readable label
export function formatEmploymentType(type: string | null | undefined): string {
  if (!type) return "Not specified";
  switch (type.toLowerCase()) {
    case "full_time":
    case "full-time":
      return "Full Time";
    case "part_time":
    case "part-time":
      return "Part Time";
    case "internship":
      return "Internship";
    case "contract":
      return "Contract";
    case "graduate_trainee":
    case "graduate trainee":
      return "Graduate Trainee";
    case "off_campus_drive":
    case "off-campus drive":
      return "Off-Campus Drive";
    default:
      // Capitalize words if not matched above
      return type
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

export interface AdminJobRecord {
  id: string;
  slug: string;
  title: string;
  company_name: string;
  location: string | null;
  employment_type: string;
  publication_status: string;
  verification_status: string;
  deadline: string | null;
  created_at: string;
  is_public_preview_accessible: boolean;
}

interface AdminJobsManagerProps {
  initialJobs: AdminJobRecord[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  initialSearch: string;
  initialPubStatus: string;
  initialVerifStatus: string;
  initialEmpType: string;
  initialSort: string;
  metrics: {
    total: number | null;
    published: number | null;
    needsVerification: number | null;
    drafts: number | null;
    closed: number | null;
    expired: number | null;
  };
}

export function AdminJobsManager({
  initialJobs,
  totalCount,
  currentPage,
  pageSize,
  initialSearch,
  initialPubStatus,
  initialVerifStatus,
  initialEmpType,
  initialSort,
  metrics,
}: AdminJobsManagerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local state for debounced search input, tracking previous prop to sync without an effect
  const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);
  const [searchInput, setSearchInput] = useState(initialSearch);

  if (prevInitialSearch !== initialSearch) {
    setPrevInitialSearch(initialSearch);
    setSearchInput(initialSearch);
  }

  // Deletion modal state
  const [deleteTarget, setDeleteTarget] = useState<AdminJobRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Push new query parameters to url with router transition
  const updateQueryParams = useCallback(
    (newParams: Record<string, string | number | null | undefined>) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()));

      Object.entries(newParams).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "" || value === "all") {
          current.delete(key);
        } else {
          current.set(key, String(value));
        }
      });

      startTransition(() => {
        const query = current.toString();
        router.push(query ? `${pathname}?${query}` : pathname);
      });
    },
    [router, pathname, searchParams]
  );

  // Debounced search handling
  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchInput.trim() !== initialSearch.trim()) {
        updateQueryParams({ search: searchInput.trim() || null, page: 1 });
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [searchInput, initialSearch, updateQueryParams]);

  const handleResetFilters = () => {
    setSearchInput("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const hasActiveFilters =
    Boolean(initialSearch.trim()) ||
    initialPubStatus !== "all" ||
    initialVerifStatus !== "all" ||
    initialEmpType !== "all" ||
    initialSort !== "newest";

  // Total pages calculation
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const fromRecord = totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const toRecord = Math.min(currentPage * pageSize, totalCount);

  // Delete execution
  const executeDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setActionFeedback(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("jobs")
        .delete()
        .eq("id", deleteTarget.id);

      if (error) {
        setActionFeedback({
          type: "error",
          message: `Failed to delete "${deleteTarget.title}": ${error.message}`,
        });
        setIsDeleting(false);
        setDeleteTarget(null);
        return;
      }

      setActionFeedback({
        type: "success",
        message: `Successfully deleted job "${deleteTarget.title}" at ${deleteTarget.company_name}.`,
      });
      setIsDeleting(false);
      setDeleteTarget(null);

      // Refresh server-side data
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setActionFeedback({
        type: "error",
        message: `Error deleting job: ${msg}`,
      });
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action feedback notification alert */}
      {actionFeedback && (
        <div
          role="alert"
          aria-live="polite"
          className={`flex items-start justify-between gap-3 p-4 rounded-xl border text-xs sm:text-sm animate-in fade-in duration-200 ${
            actionFeedback.type === "success"
              ? "border-sage/40 bg-sage-light text-forest"
              : "border-terracotta/40 bg-terracotta-soft text-terracotta-dark"
          }`}
        >
          <div className="flex items-center gap-2">
            {actionFeedback.type === "success" ? (
              <svg className="w-5 h-5 text-sage shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-terracotta shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            )}
            <span>{actionFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-charcoal-muted hover:text-charcoal font-bold p-1"
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {/* Top Editorial Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-sand shadow-subtle flex items-center justify-between">
          <div>
            <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">
              Published Live
            </span>
            <span className="font-serif text-2xl sm:text-3xl font-medium text-forest tracking-tight">
              {metrics.published?.toString() ?? "—"}
            </span>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-sage ring-2 ring-sage/20" />
        </div>

        <div className="bg-white p-4 rounded-xl border border-sand shadow-subtle flex items-center justify-between">
          <div>
            <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-terracotta-dark">
              Needs Verification
            </span>
            <span className="font-serif text-2xl sm:text-3xl font-medium text-terracotta tracking-tight">
              {metrics.needsVerification?.toString() ?? "—"}
            </span>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-terracotta ring-2 ring-terracotta/20" />
        </div>

        <div className="bg-white p-4 rounded-xl border border-sand shadow-subtle flex items-center justify-between">
          <div>
            <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">
              Draft Proposals
            </span>
            <span className="font-serif text-2xl sm:text-3xl font-medium text-charcoal tracking-tight">
              {metrics.drafts?.toString() ?? "—"}
            </span>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-sand-light border border-sand" />
        </div>

        <div className="bg-white p-4 rounded-xl border border-sand shadow-subtle flex items-center justify-between">
          <div>
            <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">
              Closed / Expired
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="font-serif text-2xl sm:text-3xl font-medium text-charcoal-muted tracking-tight">
                {metrics.closed === null || metrics.expired === null
                  ? "—"
                  : (metrics.closed + metrics.expired).toString()}
              </span>
              <span className="text-[10px] text-charcoal-muted">
                ({metrics.closed?.toString() ?? "—"} closed · {metrics.expired?.toString() ?? "—"} expired)
              </span>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-charcoal-muted/30" />
        </div>
      </div>

      {/* Control & Filter Box */}
      <div className="bg-white p-4 sm:p-6 rounded-xl border border-sand shadow-card space-y-4">
        {/* Search Row */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch">
          <div className="relative flex-1">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-charcoal-muted pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by job title or company name…"
              className="w-full pl-10 pr-9 py-2 rounded-lg bg-sand-light/50 text-charcoal text-xs sm:text-sm border border-sand focus:border-forest focus:bg-white focus:outline-none transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-charcoal-muted hover:text-charcoal p-1 text-xs"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Filter Selects Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {/* Publication Status Filter */}
            <div className="relative">
              <label htmlFor="filter-pub-status" className="sr-only">Publication status</label>
              <select
                id="filter-pub-status"
                value={initialPubStatus}
                onChange={(e) => updateQueryParams({ pub_status: e.target.value, page: 1 })}
                className="w-full appearance-none bg-sand-light/50 text-charcoal text-xs border border-sand py-2 pl-3 pr-8 rounded-lg focus:border-forest focus:bg-white focus:outline-none font-medium cursor-pointer"
              >
                <option value="all">Status: All</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="closed">Closed</option>
                <option value="expired">Expired</option>
              </select>
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-charcoal-muted">▼</span>
            </div>

            {/* Verification Status Filter */}
            <div className="relative">
              <label htmlFor="filter-verif-status" className="sr-only">Verification status</label>
              <select
                id="filter-verif-status"
                value={initialVerifStatus}
                onChange={(e) => updateQueryParams({ verif_status: e.target.value, page: 1 })}
                className="w-full appearance-none bg-sand-light/50 text-charcoal text-xs border border-sand py-2 pl-3 pr-8 rounded-lg focus:border-forest focus:bg-white focus:outline-none font-medium cursor-pointer"
              >
                <option value="all">Audit: All</option>
                <option value="verified">Verified</option>
                <option value="unverified">Unverified</option>
                <option value="needs_recheck">Needs Recheck</option>
                <option value="rejected">Rejected</option>
              </select>
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-charcoal-muted">▼</span>
            </div>

            {/* Employment Type Filter */}
            <div className="relative col-span-2 sm:col-span-1">
              <label htmlFor="filter-emp-type" className="sr-only">Employment type</label>
              <select
                id="filter-emp-type"
                value={initialEmpType}
                onChange={(e) => updateQueryParams({ emp_type: e.target.value, page: 1 })}
                className="w-full appearance-none bg-sand-light/50 text-charcoal text-xs border border-sand py-2 pl-3 pr-8 rounded-lg focus:border-forest focus:bg-white focus:outline-none font-medium cursor-pointer"
              >
                <option value="all">Type: All</option>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
                <option value="graduate_trainee">Graduate Trainee</option>
              </select>
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-charcoal-muted">▼</span>
            </div>
          </div>
        </div>

        {/* Active Filter Strip & Sorting Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-sand/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
              Active Criteria:
            </span>
            {!hasActiveFilters ? (
              <span className="text-xs text-charcoal-muted italic">
                No filters applied
              </span>
            ) : (
              <>
                {initialSearch.trim() && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-sand-light text-charcoal text-xs border border-sand">
                    <span>Search: &quot;<strong>{initialSearch}</strong>&quot;</span>
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      className="hover:text-terracotta ml-0.5 font-bold"
                      aria-label="Remove search filter"
                    >
                      ×
                    </button>
                  </span>
                )}
                {initialPubStatus !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-sand-light text-charcoal text-xs border border-sand capitalize">
                    <span>Status: <strong>{initialPubStatus}</strong></span>
                    <button
                      type="button"
                      onClick={() => updateQueryParams({ pub_status: null, page: 1 })}
                      className="hover:text-terracotta ml-0.5 font-bold"
                      aria-label="Remove status filter"
                    >
                      ×
                    </button>
                  </span>
                )}
                {initialVerifStatus !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-sand-light text-charcoal text-xs border border-sand capitalize">
                    <span>Audit: <strong>{initialVerifStatus.replace(/_/g, " ")}</strong></span>
                    <button
                      type="button"
                      onClick={() => updateQueryParams({ verif_status: null, page: 1 })}
                      className="hover:text-terracotta ml-0.5 font-bold"
                      aria-label="Remove verification filter"
                    >
                      ×
                    </button>
                  </span>
                )}
                {initialEmpType !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-sand-light text-charcoal text-xs border border-sand">
                    <span>Type: <strong>{formatEmploymentType(initialEmpType)}</strong></span>
                    <button
                      type="button"
                      onClick={() => updateQueryParams({ emp_type: null, page: 1 })}
                      className="hover:text-terracotta ml-0.5 font-bold"
                      aria-label="Remove employment type filter"
                    >
                      ×
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-forest hover:underline font-semibold ml-1 cursor-pointer"
                >
                  Reset Filters
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span className="text-xs text-charcoal-muted">
              Sort by:
            </span>
            <div className="relative">
              <label htmlFor="sort-selector" className="sr-only">Sort by</label>
              <select
                id="sort-selector"
                value={initialSort}
                onChange={(e) => updateQueryParams({ sort: e.target.value, page: 1 })}
                className="appearance-none bg-sand-light/50 text-charcoal text-xs border border-sand py-1.5 pl-3 pr-7 rounded-lg focus:border-forest focus:outline-none font-medium cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="deadline_earliest">Deadline (Earliest)</option>
                <option value="deadline_latest">Deadline (Latest)</option>
              </select>
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-charcoal-muted">▼</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-xl border border-sand shadow-card overflow-hidden relative">
        {isPending && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center z-10">
            <div className="flex items-center gap-2 text-xs font-semibold text-forest bg-white border border-sand px-4 py-2 rounded-lg shadow-elevated">
              <svg className="animate-spin h-4 w-4 text-forest" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Updating repository records…</span>
            </div>
          </div>
        )}

        <div className="overflow-x-auto min-h-[380px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sand bg-sand-light/60 text-charcoal-muted uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Job &amp; Company</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Publication</th>
                <th className="py-3 px-4 font-semibold">Verification</th>
                <th className="py-3 px-4 font-semibold">Deadline</th>
                <th className="py-3 px-4 font-semibold">Created</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {initialJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-charcoal-muted">
                    <div className="max-w-sm mx-auto space-y-2">
                      <p className="font-serif text-base font-medium text-charcoal">
                        No matching jobs found
                      </p>
                      <p className="text-xs text-charcoal-muted leading-relaxed">
                        No records in the FreshersOrbit repository match your search keywords or filter criteria.
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-3 inline-flex items-center px-3 py-1.5 rounded-md bg-forest text-white text-xs font-semibold"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                initialJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-sand-light/30 transition-colors">
                    {/* Job & Company */}
                    <td className="py-3.5 px-4 min-w-[200px] max-w-[280px]">
                      <div className="font-semibold text-charcoal leading-tight truncate" title={job.title}>
                        {job.title}
                      </div>
                      <div className="text-charcoal-muted text-[11px] truncate mt-0.5" title={job.company_name}>
                        {job.company_name}
                      </div>
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-charcoal">
                      {job.location || "Not specified"}
                    </td>

                    {/* Employment Type */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-charcoal">
                      {formatEmploymentType(job.employment_type)}
                    </td>

                    {/* Publication Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          job.publication_status === "published"
                            ? "bg-sage-light text-sage border border-sage/20"
                            : job.publication_status === "draft"
                            ? "bg-sand-light text-charcoal border border-sand"
                            : "bg-charcoal/5 text-charcoal-muted border border-sand"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            job.publication_status === "published"
                              ? "bg-sage"
                              : job.publication_status === "draft"
                              ? "bg-charcoal-muted"
                              : "bg-charcoal/40"
                          }`}
                        />
                        {job.publication_status}
                      </span>
                    </td>

                    {/* Verification Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                          job.verification_status === "verified"
                            ? "text-sage"
                            : "text-terracotta"
                        }`}
                      >
                        {job.verification_status === "verified" ? (
                          <svg className="w-3.5 h-3.5 text-sage" fill="currentColor" viewBox="0 0 20 20" aria-label="Verified">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5 text-terracotta" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-label="Unverified">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                        )}
                        <span>{job.verification_status}</span>
                      </span>
                    </td>

                    {/* Deadline */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-charcoal">
                      {job.deadline ? (
                        <span className="font-medium">
                          {new Date(job.deadline).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      ) : (
                        <span className="text-charcoal-muted">Not specified</span>
                      )}
                    </td>

                    {/* Created Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-charcoal-muted text-[11px]">
                      {new Date(job.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    {/* Row Actions */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {/* Preview Action */}
                        {job.is_public_preview_accessible ? (
                          <Link
                            href={`/jobs/${job.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded text-charcoal-muted hover:text-forest hover:bg-sand-light transition-colors"
                            title="Preview public listing"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </Link>
                        ) : (
                          <span
                            className="p-1.5 text-charcoal-muted/40 cursor-not-allowed"
                            title="Public preview unavailable: Record is not in published & verified state"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                            </svg>
                          </span>
                        )}

                        {/* Edit Action (Active Link to Edit Route) */}
                        <Link
                          href={`/admin/jobs/${job.id}/edit`}
                          className="p-1.5 rounded text-charcoal-muted hover:text-forest hover:bg-sand-light transition-colors"
                          title="Edit job listing"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span className="sr-only">Edit job</span>
                        </Link>

                        {/* Delete Action Trigger */}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(job)}
                          className="p-1.5 rounded text-charcoal-muted hover:text-terracotta hover:bg-terracotta-soft transition-colors"
                          title="Delete record"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-sand bg-sand-light/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-charcoal-muted">
            Showing <strong className="text-charcoal font-semibold">{fromRecord}</strong> to{" "}
            <strong className="text-charcoal font-semibold">{toRecord}</strong> of{" "}
            <strong className="text-charcoal font-semibold">{totalCount}</strong> records
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1 || isPending}
              onClick={() => updateQueryParams({ page: currentPage - 1 })}
              className="px-3 py-1.5 rounded border border-sand bg-white text-charcoal hover:bg-sand-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium inline-flex items-center gap-1"
            >
              <span>Previous</span>
            </button>

            <span className="px-3 py-1 font-mono text-[11px] text-charcoal-muted">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages || isPending}
              onClick={() => updateQueryParams({ page: currentPage + 1 })}
              className="px-3 py-1.5 rounded border border-sand bg-white text-charcoal hover:bg-sand-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium inline-flex items-center gap-1"
            >
              <span>Next</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Job Deletion */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Job Record?"
        description="Are you sure you want to delete this job listing? This action permanently removes the record from the repository and cannot be undone."
        itemName={deleteTarget?.title}
        itemSubtitle={deleteTarget?.company_name}
        confirmLabel="Delete Job"
        cancelLabel="Keep Record"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={executeDelete}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
