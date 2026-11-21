"use client";

import { QUICK_FILTERS } from "@/lib/public-listings";
import { useJobDiscovery } from "@/components/job-discovery";

type FilterChipsProps = {
  layout?: "horizontal" | "stacked";
};

export function FilterChips({ layout = "horizontal" }: FilterChipsProps) {
  const { activeFilter, setActiveFilter } = useJobDiscovery();
  const isStacked = layout === "stacked";

  return (
    <div
      className={
        isStacked
          ? "flex flex-col gap-2"
          : "no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      }
      role="group"
      aria-label="Filter roles by category or batch"
    >
      <span
        className={`text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase ${
          isStacked ? "mb-1 block" : "mr-1 shrink-0"
        }`}
      >
        <span className="sm:hidden">Filter:</span>
        <span className="hidden sm:inline">Quick Browse:</span>
      </span>

      {QUICK_FILTERS.map((label) => {
        const isSelected = activeFilter === label;
        return (
          <button
            key={label}
            type="button"
            onClick={() => setActiveFilter(label)}
            className={`min-h-11 rounded-md border px-3 py-1.5 text-xs transition-all cursor-pointer ${
              isStacked ? "w-full text-left" : "shrink-0"
            } ${
              isSelected
                ? "border-forest bg-forest text-white font-medium shadow-subtle"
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
