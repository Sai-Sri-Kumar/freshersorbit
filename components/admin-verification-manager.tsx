"use client";

import { useState, useTransition, useCallback, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatEmploymentType } from "@/components/admin-jobs-manager";
import Link from "next/link";

// Types for a job record needed in verification UI
export interface VerificationJobRecord {
  id: string;
  slug: string;
  title: string;
  company_name: string;
  location: string | null;
  employment_type: string;
  eligibility: string | null;
  skills: string[];
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_disclosed: boolean;
  deadline: string | null;
  source_url: string | null;
  application_url: string | null;
  publication_status: string;
  verification_status: string;
  verified_at: string | null;
  created_at: string;
}

interface VerificationManagerProps {
  initialJobs: VerificationJobRecord[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  initialSearch: string;
  initialStatus: string; // "pending", "unverified", "needs_recheck", "verified", "rejected", "all"
  initialSort: string; // "newest", "oldest", "deadline"
}

export function VerificationManager({
  initialJobs,
  totalCount,
  currentPage,
  pageSize,
  initialSearch,
  initialStatus,
  initialSort,
}: VerificationManagerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // UI state for filters
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [status, setStatus] = useState(initialStatus);
  const [sort, setSort] = useState(initialSort);

  // Confirmation dialog state
  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Sync props when URL changes (e.g., back/forward navigation)
  // Removed to avoid redundant state updates and lint warning.

  // Helper to update query params in URL
  const updateQuery = useCallback(
    (updates: Record<string, string | null>) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()));
      Object.entries(updates).forEach(([k, v]) => {
        if (v === null || v === "" || v === "all") current.delete(k);
        else current.set(k, v);
      });
      startTransition(() => {
        const q = current.toString();
        router.push(q ? `${pathname}?${q}` : pathname);
      });
    },
    [router, pathname, searchParams]
  );

  // Debounced search effect
  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchInput.trim() !== initialSearch.trim()) {
        updateQuery({ search: searchInput.trim() || null, page: "1" });
      }
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput, initialSearch, updateQuery]);

  // Handlers for filter controls
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const v = e.target.value;
    setStatus(v);
    updateQuery({ status: v === "all" ? null : v, page: "1" });
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const v = e.target.value;
    setSort(v);
    updateQuery({ sort: v, page: "1" });
  };

  const handleReset = () => {
    setSearchInput("");
    setStatus("pending");
    setSort("newest");
    startTransition(() => {
      router.push(pathname);
    });
  };

  // Action helpers – each opens a confirmation dialog then performs the update
  const supabase = createBrowserSupabaseClient();

  const performUpdate = async (jobId: string, updates: Record<string, unknown>) => {
    const { error } = await supabase.from("jobs").update(updates).eq("id", jobId);
    if (error) throw error;
    router.refresh();
  };

  const askConfirm = (
    title: string,
    message: string,
    onConfirm: () => Promise<void>
  ) => {
    setConfirm({ open: true, title, message, onConfirm });
  };

  const handleVerify = (job: VerificationJobRecord) => {
    askConfirm(
      "Verify Job",
      `Mark "${job.title}" as verified? This will set verification_status to "verified" and record the timestamp.`,
      async () => {
        await performUpdate(job.id, {
          verification_status: "verified",
          verified_at: new Date().toISOString(),
        });
      }
    );
  };

  const handleNeedsRecheck = (job: VerificationJobRecord) => {
    askConfirm(
      "Mark as Needs Recheck",
      `Set "${job.title}" to needs recheck? This removes any verified flag.`,
      async () => {
        await performUpdate(job.id, { verification_status: "needs_recheck" });
      }
    );
  };

  const handleReject = (job: VerificationJobRecord) => {
    askConfirm(
      "Reject Job",
      `Reject "${job.title}"? The job will stay in the database but will never be publicly visible.`,
      async () => {
        await performUpdate(job.id, { verification_status: "rejected" });
      }
    );
  };

  const handlePublish = (job: VerificationJobRecord) => {
    // Only allow if verified and draft, and not expired
    if (job.publication_status !== "draft") return;
    const now = new Date();
    if (job.deadline && new Date(job.deadline) < now) {
      alert("Cannot publish: deadline has passed.");
      return;
    }
    if (job.expires_at && new Date(job.expires_at) < now) {
      alert("Cannot publish: job has expired.");
      return;
    }
    askConfirm(
      "Publish Job",
      `Publish "${job.title}"? This will make the job publicly visible.`,
      async () => {
        await performUpdate(job.id, { publication_status: "published" });
      }
    );
  };

  // UI rendering
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const fromRecord = totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const toRecord = Math.min(currentPage * pageSize, totalCount);

  const hasActiveFilters =
    searchInput.trim() || status !== "pending" || sort !== "newest";

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-surface-container-low p-4 rounded-lg">
        <input
          type="text"
          placeholder="Search by title or company"
          className="flex-1 rounded border border-outline-variant px-2 py-1 text-sm"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          value={status}
          onChange={handleStatusChange}
          className="rounded border border-outline-variant px-2 py-1 text-sm"
        >
          <option value="pending">Pending (Unverified &amp; Needs Recheck)</option>
          <option value="unverified">Unverified</option>
          <option value="needs_recheck">Needs Recheck</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="all">All</option>
        </select>
        <select
          value={sort}
          onChange={handleSortChange}
          className="rounded border border-outline-variant px-2 py-1 text-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="deadline">Deadline earliest</option>
        </select>
        <button
          onClick={handleReset}
          className="px-3 py-1 text-sm bg-terracotta-soft text-terracotta-dark rounded hover:bg-terracotta-dark hover:text-white"
          disabled={!hasActiveFilters}
        >
          Reset Filters
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-outline-variant">
        <table className="w-full table-auto text-sm">
          <thead className="bg-surface-container-highest">
            <tr>
              <th className="px-4 py-2 text-left">Title</th>
              <th className="px-4 py-2 text-left">Company</th>
              <th className="px-4 py-2 text-left">Location</th>
              <th className="px-4 py-2 text-left">Type</th>
              <th className="px-4 py-2 text-left">Skills</th>
              <th className="px-4 py-2 text-left">Salary</th>
              <th className="px-4 py-2 text-left">Deadline</th>
              <th className="px-4 py-2 text-left">Verification</th>
              <th className="px-4 py-2 text-left">Publication</th>
              <th className="px-4 py-2 text-left">Created</th>
              <th className="px-4 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {initialJobs.map((job) => (
              <tr key={job.id} className="border-t border-outline-variant">
                <td className="px-4 py-2 font-medium">
                  <Link href={`/admin/jobs/${job.id}/edit`} className="text-forest hover:underline">
                    {job.title}
                  </Link>
                </td>
                <td className="px-4 py-2">{job.company_name}</td>
                <td className="px-4 py-2">{job.location ?? "—"}</td>
                <td className="px-4 py-2">{formatEmploymentType(job.employment_type)}</td>
                <td className="px-4 py-2">
                  {job.skills.map((s) => (
                    <span
                      key={s}
                      className="inline-block mr-1 mb-1 px-2 py-0.5 bg-sage-light text-sage-dark text-xs rounded"
                    >
                      {s}
                    </span>
                  ))}
                </td>
                <td className="px-4 py-2">
                  {job.salary_disclosed
                    ? `${job.salary_currency} ${job.salary_min ?? ""}${job.salary_min && job.salary_max ? "–" : ""}${
                        job.salary_max ?? ""
                      }`
                    : "Undisclosed"}
                </td>
                <td className="px-4 py-2">{job.deadline ? new Date(job.deadline).toLocaleDateString() : "—"}</td>
                <td className="px-4 py-2 capitalize">{job.verification_status.replace("_", " ")}</td>
                <td className="px-4 py-2 capitalize">{job.publication_status}</td>
                <td className="px-4 py-2">{new Date(job.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-2 space-x-1">
                  {/* Verify */}
                  {job.verification_status !== "verified" && (
                    <button
                      onClick={() => handleVerify(job)}
                      className="px-2 py-1 text-xs bg-success-light text-success-dark rounded hover:bg-success-dark"
                      disabled={isPending}
                    >
                      Verify
                    </button>
                  )}
                  {/* Needs Recheck */}
                  {job.verification_status !== "needs_recheck" && (
                    <button
                      onClick={() => handleNeedsRecheck(job)}
                      className="px-2 py-1 text-xs bg-warning-light text-warning-dark rounded hover:bg-warning-dark"
                      disabled={isPending}
                    >
                      Recheck
                    </button>
                  )}
                  {/* Reject */}
                  {job.verification_status !== "rejected" && (
                    <button
                      onClick={() => handleReject(job)}
                      className="px-2 py-1 text-xs bg-error-light text-error-dark rounded hover:bg-error-dark"
                      disabled={isPending}
                    >
                      Reject
                    </button>
                  )}
                  {/* Publish */}
                  {job.verification_status === "verified" && job.publication_status === "draft" && (
                    <button
                      onClick={() => handlePublish(job)}
                      className="px-2 py-1 text-xs bg-primary-light text-primary-dark rounded hover:bg-primary-dark"
                      disabled={isPending}
                    >
                      Publish
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <span>
          Showing {fromRecord}–{toRecord} of {totalCount}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => updateQuery({ page: String(Math.max(1, currentPage - 1)) })}
            className="px-3 py-1 rounded bg-sand-light text-charcoal hover:bg-sand"
            disabled={currentPage === 1 || isPending}
          >
            Previous
          </button>
          <button
            onClick={() => updateQuery({ page: String(Math.min(totalPages, currentPage + 1)) })}
            className="px-3 py-1 rounded bg-sand-light text-charcoal hover:bg-sand"
            disabled={currentPage === totalPages || isPending}
          >
            Next
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirm && (
        <ConfirmDialog
          open={confirm.open}
          title={confirm.title}
          message={confirm.message}
          onConfirm={async () => {
            try {
              await confirm.onConfirm();
            } catch (e: unknown) {
              alert(e?.message ?? "An error occurred.");
            } finally {
              setConfirm(null);
            }
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
