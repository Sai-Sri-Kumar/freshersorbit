"use client";

import React, { useState, useMemo } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import {
  ExpiryManagementMetrics,
  ExpiryFilterOption,
} from "@/components/ExpiryManagementMetrics";
import { ExpiryManagementCard } from "@/components/ExpiryManagementCard";
import { ExpiryDateModal } from "@/components/ExpiryDateModal";
import { CloseJobModal } from "@/components/CloseJobModal";
import { JobDetailDrawer } from "@/components/JobDetailDrawer";
import { Job } from "@/lib/types/job";
import {
  isActiveJob,
  isExpiringSoon,
  isExpiredListing,
  isNoExpirySet,
} from "@/lib/helpers/date";
import { Search, ArrowUpDown, Filter, RotateCcw } from "lucide-react";

export type ExpirySortOption = "earliest" | "latest" | "recent";

interface ExpiryManagementClientProps {
  initialJobs: Job[];
  userEmail?: string;
  unverifiedCount?: number;
}

export default function ExpiryManagementClient({
  initialJobs,
  userEmail,
  unverifiedCount = 0,
}: ExpiryManagementClientProps) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ExpiryFilterOption>("All Jobs");
  const [sort, setSort] = useState<ExpirySortOption>("earliest");

  // Drawer state
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Expiry date modal state
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: "set" | "extend";
    job: Job | null;
  }>({
    isOpen: false,
    mode: "set",
    job: null,
  });

  // Success toast message
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Close Job modal state
  const [closeJobTarget, setCloseJobTarget] = useState<Job | null>(null);

  const handleOpenCloseJob = (job: Job) => {
    setCloseJobTarget(job);
  };

  const handleCloseJobModalClose = () => {
    setCloseJobTarget(null);
  };

  const handleCloseJobSuccess = (updated: Job) => {
    handleUpdateJob(updated);
    setToastMsg(
      `Listing "${updated.title}" at ${updated.company_name} closed successfully. It is no longer publicly visible.`
    );
    setTimeout(() => {
      setToastMsg((current) => (current ? null : current));
    }, 5000);
  };

  const handleOpenSetExpiry = (job: Job) => {
    setModalState({
      isOpen: true,
      mode: "set",
      job,
    });
  };

  const handleOpenExtendExpiry = (job: Job) => {
    setModalState({
      isOpen: true,
      mode: "extend",
      job,
    });
  };

  const handleCloseModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleExpirySuccess = (updated: Job) => {
    handleUpdateJob(updated);
    setToastMsg(
      modalState.mode === "set"
        ? `Expiry date set successfully for "${updated.title}".`
        : `Expiry date extended successfully for "${updated.title}".`
    );
    setTimeout(() => {
      setToastMsg((current) => (current ? null : current));
    }, 5000);
  };

  const handleViewDetails = (job: Job) => {
    setSelectedJob(job);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedJob(null);
  };

  const handleUpdateJob = (updated: Job) => {
    setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
    setSelectedJob((prev) => (prev?.id === updated.id ? updated : prev));
  };

  const handleResetFilters = () => {
    setFilter("All Jobs");
    setSearch("");
    setSort("earliest");
  };

  // Compute live summary metrics from the current job list
  const metrics = useMemo(() => {
    let active = 0;
    let expiringSoon = 0;
    let expired = 0;
    let noExpiry = 0;

    for (const job of jobs) {
      if (isActiveJob(job)) active++;
      if (isExpiringSoon(job)) expiringSoon++;
      if (isExpiredListing(job)) expired++;
      if (isNoExpirySet(job)) noExpiry++;
    }

    return {
      active,
      expiringSoon,
      expired,
      noExpiry,
    };
  }, [jobs]);

  // Filter & Search
  const filteredJobs = useMemo(() => {
    const trimmedSearch = search.trim().toLowerCase();

    return jobs.filter((job) => {
      // 1. Filter condition
      const matchesFilter = (() => {
        switch (filter) {
          case "All Jobs":
            return true;
          case "Expiring Soon":
            return isExpiringSoon(job);
          case "Expired":
            return isExpiredListing(job);
          case "Active":
            return isActiveJob(job);
          case "No Expiry Set":
            return isNoExpirySet(job);
          default:
            return true;
        }
      })();

      if (!matchesFilter) return false;

      // 2. Search condition (title or company_name)
      if (trimmedSearch) {
        const matchesTitle = job.title.toLowerCase().includes(trimmedSearch);
        const matchesCompany = job.company_name.toLowerCase().includes(trimmedSearch);
        if (!matchesTitle && !matchesCompany) return false;
      }

      return true;
    });
  }, [jobs, filter, search]);

  // Sort
  const sortedJobs = useMemo(() => {
    const list = [...filteredJobs];

    list.sort((a, b) => {
      if (sort === "earliest") {
        // Earliest expiry first; null expires_at placed at the end
        if (a.expires_at && b.expires_at) {
          return new Date(a.expires_at).getTime() - new Date(b.expires_at).getTime();
        }
        if (a.expires_at && !b.expires_at) return -1;
        if (!a.expires_at && b.expires_at) return 1;
        // Fallback to recent
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }

      if (sort === "latest") {
        // Latest expiry first; null expires_at placed at the end
        if (a.expires_at && b.expires_at) {
          return new Date(b.expires_at).getTime() - new Date(a.expires_at).getTime();
        }
        if (a.expires_at && !b.expires_at) return -1;
        if (!a.expires_at && b.expires_at) return 1;
        // Fallback to recent
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }

      // Recently created
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return list;
  }, [filteredJobs, sort]);

  const filterTabs: ExpiryFilterOption[] = [
    "All Jobs",
    "Expiring Soon",
    "Expired",
    "Active",
    "No Expiry Set",
  ];

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      {/* Sidebar Navigation */}
      <AdminSidebar userEmail={userEmail} unverifiedCount={unverifiedCount} />

      {/* Main Content Pane */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* Toast Notification */}
          {toastMsg && (
            <div className="mb-4 p-3.5 bg-[#DCE6DA] border border-forest/20 text-[#1A382B] rounded-lg text-xs sm:text-sm font-medium flex items-center justify-between shadow-subtle animate-in fade-in duration-200">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-forest" />
                {toastMsg}
              </span>
              <button
                type="button"
                onClick={() => setToastMsg(null)}
                className="text-[#1A382B]/70 hover:text-[#1A382B] text-xs font-semibold px-2 py-0.5 rounded"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Top Operational Header */}
          <div className="border-b border-sand pb-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-forest tracking-tight">
                  Expiry Management
                </h1>
                <p className="text-xs sm:text-sm text-charcoal-muted mt-1.5 max-w-2xl">
                  Monitor listing expirations, application deadlines, and enforce listing freshness across published dispatches.
                </p>
              </div>

              <div className="text-xs text-charcoal-muted font-sans sm:text-right">
                <span className="font-semibold text-forest">{jobs.length}</span> total listings in database
              </div>
            </div>
          </div>

          {/* Real-time Summary Metrics */}
          <ExpiryManagementMetrics
            activeCount={metrics.active}
            expiringSoonCount={metrics.expiringSoon}
            expiredCount={metrics.expired}
            noExpiryCount={metrics.noExpiry}
            selectedFilter={filter}
            onSelectFilter={setFilter}
          />

          {/* Controls: Filter Tabs, Search & Sort */}
          <section className="mt-8 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-xs font-semibold text-charcoal-muted uppercase tracking-wider mr-1 hidden sm:inline-flex items-center gap-1">
                  <Filter className="h-3.5 w-3.5" />
                  Filter:
                </span>
                {filterTabs.map((tab) => {
                  const isSelected = filter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                        isSelected
                          ? "bg-forest text-white shadow-sm"
                          : "bg-white text-charcoal border border-sand hover:border-charcoal-muted/50"
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              {/* Search and Sort Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                {/* Search Input */}
                <div className="relative min-w-[240px] sm:w-[280px]">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-muted pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title or company..."
                    className="w-full pl-9 pr-8 py-1.5 text-xs sm:text-sm bg-white border border-sand rounded-md text-charcoal placeholder:text-charcoal-muted/60 focus:outline-none focus:ring-2 focus:ring-forest focus:border-forest"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-charcoal-muted hover:text-charcoal text-xs"
                      aria-label="Clear search"
                    >
                      &times;
                    </button>
                  )}
                </div>

                {/* Sort Dropdown */}
                <div className="relative flex items-center">
                  <ArrowUpDown className="h-3.5 w-3.5 absolute left-3 text-charcoal-muted pointer-events-none" />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as ExpirySortOption)}
                    className="pl-8 pr-7 py-1.5 text-xs sm:text-sm bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:ring-2 focus:ring-forest appearance-none cursor-pointer"
                  >
                    <option value="earliest">Earliest expiry first</option>
                    <option value="latest">Latest expiry first</option>
                    <option value="recent">Recently created</option>
                  </select>
                </div>

                {/* Clear / Reset button */}
                {(filter !== "All Jobs" || search || sort !== "earliest") && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs text-charcoal-muted hover:text-forest transition-colors"
                    title="Reset all filters"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Results count indicator */}
          <div className="mt-4 flex items-center justify-between text-xs text-charcoal-muted px-1">
            <span>
              Showing <strong className="text-charcoal font-semibold">{sortedJobs.length}</strong> {sortedJobs.length === 1 ? "listing" : "listings"}
              {filter !== "All Jobs" && ` in "${filter}"`}
              {search && ` matching "${search}"`}
            </span>
          </div>

          {/* Job Listings Cards List */}
          <div className="mt-4 space-y-4">
            {jobs.length === 0 ? (
              // Empty database state
              <div className="rounded-lg border border-dashed border-sand bg-white p-12 text-center">
                <h3 className="font-serif text-lg font-medium text-forest">
                  No Job Listings Found
                </h3>
                <p className="text-xs sm:text-sm text-charcoal-muted mt-1 max-w-md mx-auto">
                  There are currently no job records in the database. When new listings are created or dispatched, they will appear here.
                </p>
              </div>
            ) : sortedJobs.length === 0 ? (
              // Empty filtered state
              <div className="rounded-lg border border-dashed border-sand bg-white p-12 text-center">
                <h3 className="font-serif text-lg font-medium text-forest">
                  No Listings Match Your Criteria
                </h3>
                <p className="text-xs sm:text-sm text-charcoal-muted mt-1 max-w-md mx-auto">
                  No jobs matched your current filter ({filter})
                  {search ? ` and search query "${search}"` : ""}. Try selecting a different filter or clearing search terms.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-forest hover:bg-forest-dark rounded-md transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters &amp; Search
                </button>
              </div>
            ) : (
              sortedJobs.map((job) => (
                <ExpiryManagementCard
                  key={job.id}
                  job={job}
                  onViewDetails={handleViewDetails}
                  onSetExpiry={handleOpenSetExpiry}
                  onExtendExpiry={handleOpenExtendExpiry}
                  onCloseJob={handleOpenCloseJob}
                />
              ))
            )}
          </div>
        </main>
      </div>

      {/* Set / Extend Expiry Modal */}
      <ExpiryDateModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        job={modalState.job}
        onClose={handleCloseModal}
        onSuccess={handleExpirySuccess}
      />

      {/* Close Job Confirmation Modal */}
      <CloseJobModal
        isOpen={Boolean(closeJobTarget)}
        job={closeJobTarget}
        onClose={handleCloseJobModalClose}
        onSuccess={handleCloseJobSuccess}
      />

      {/* Reused Job Detail Drawer */}
      {selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          isOpen={isDrawerOpen}
          onClose={handleCloseDrawer}
          onUpdateJob={handleUpdateJob}
        />
      )}
    </div>
  );
}

