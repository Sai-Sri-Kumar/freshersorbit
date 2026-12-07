"use client";

import { QUICK_FILTERS } from "@/lib/public-listings";
import { useJobDiscovery } from "@/components/job-discovery";

type FilterChipsProps = {
  layout?: "horizontal" | "stacked";
  includeNonIt?: boolean;
};

export function FilterChips({ layout = "horizontal", includeNonIt = false }: FilterChipsProps) {
  const { activeFilter, setActiveFilter } = useJobDiscovery();
  const isStacked = layout === "stacked";
  const filters = includeNonIt ? [...QUICK_FILTERS.slice(0, 2), "Non IT", ...QUICK_FILTERS.slice(2)] : QUICK_FILTERS;

  return (
    <div
      className={isStacked ? "flex flex-col gap-2" : "flex flex-wrap items-center gap-1.5 sm:gap-2"}
      role="group"
      aria-label="Filter roles by category or batch"
    >
      <span className={`shrink-0 text-[10px] font-medium text-ivory/90 ${isStacked ? "mb-1 block" : "mr-1"}`}>
        <span className="sm:hidden">Filter:</span>
        <span className="hidden sm:inline">Quick Browse:</span>
      </span>

      {filters.map((label) => {
        const isSelected = activeFilter === label;
        return (
          <button
            key={label}
            type="button"
            onClick={() => setActiveFilter(label)}
            aria-pressed={isSelected}
            className={`min-h-8 rounded-full border px-3 py-1.5 text-[11px] transition-colors cursor-pointer ${isStacked ? "w-full text-left" : "shrink-0"
              } ${isSelected
                ? "border-sage-soft bg-sage-soft text-forest font-semibold"
                : "border-white/35 bg-transparent text-ivory hover:border-ivory hover:bg-white/10"
              }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
