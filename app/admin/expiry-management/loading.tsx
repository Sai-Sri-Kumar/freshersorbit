import React from "react";

export default function ExpiryManagementLoading() {
  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-pulse">
          {/* Header Skeleton */}
          <div className="border-b border-sand pb-5">
            <div className="h-8 w-64 bg-sand rounded mb-2" />
            <div className="h-4 w-96 bg-sand/60 rounded" />
          </div>

          {/* Metrics Skeleton */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-lg bg-sand/50 p-4" />
            ))}
          </div>

          {/* Filter Bar Skeleton */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-8 w-24 bg-sand/60 rounded-md" />
              ))}
            </div>
            <div className="h-8 w-64 bg-sand/60 rounded-md" />
          </div>

          {/* Cards Skeleton */}
          <div className="mt-8 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 rounded-lg bg-white border border-sand p-6 space-y-3">
                <div className="h-4 w-32 bg-sand rounded" />
                <div className="h-6 w-72 bg-sand rounded" />
                <div className="h-4 w-48 bg-sand/70 rounded" />
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

