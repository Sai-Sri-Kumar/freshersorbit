"use client";

import { useState } from "react";
import { SAMPLE_FILTERS } from "@/lib/sample-listings";

type FilterChipsProps = {
  layout?: "horizontal" | "stacked";
};

export function FilterChips({ layout = "horizontal" }: FilterChipsProps) {
  const [selectedFilter, setSelectedFilter] = useState<string>("All Roles");
  const isStacked = layout === "stacked";

  return (
    <div
      className={
        isStacked
          ? "flex flex-col gap-2"
          : "no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      }
      role="group"
      aria-label="Filter roles by category"
    >
      <span
        className={`text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase ${
          isStacked ? "mb-1 block" : "mr-1 shrink-0"
        }`}
      >
        <span className="sm:hidden">Filter:</span>
        <span className="hidden sm:inline">Quick Browse:</span>
      </span>

      {SAMPLE_FILTERS.map((label) => {
        const isSelected = selectedFilter === label;
        return (
          <button
            key={label}
            type="button"
            onClick={() => setSelectedFilter(label)}
            className={`rounded-md border px-3 py-1.5 text-xs transition-all ${
              isStacked ? "w-full text-left" : "shrink-0"
            } ${
              isSelected
                ? "border-forest/20 bg-forest text-white font-medium shadow-subtle sm:bg-forest"
                : "border-sand bg-white font-normal text-charcoal hover:border-charcoal hover:bg-sand-light shadow-subtle"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
