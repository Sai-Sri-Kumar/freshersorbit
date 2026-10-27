import { SAMPLE_FILTERS } from "@/lib/sample-listings";

type FilterChipsProps = {
  layout?: "horizontal" | "stacked";
};

export function FilterChips({ layout = "horizontal" }: FilterChipsProps) {
  const isStacked = layout === "stacked";

  return (
    <div
      className={
        isStacked
          ? "flex flex-col gap-2"
          : "no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      }
      role="group"
      aria-label="Listing filters (not yet implemented)"
    >
      <span
        className={`text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase ${isStacked ? "" : "mr-1 shrink-0"}`}
      >
        Filter
      </span>
      <p className="sr-only">
        These chips are visual only. Filtering is not implemented.
      </p>
      {SAMPLE_FILTERS.map((label, index) => (
        <button
          key={label}
          type="button"
          disabled
          aria-disabled="true"
          title="Filtering is not implemented yet"
          className={`rounded-md border px-3 py-1.5 text-xs disabled:cursor-not-allowed ${
            isStacked ? "w-full text-left" : "shrink-0"
          } ${
            index === 0
              ? "border-forest/20 bg-sage-soft font-medium text-forest"
              : "border-sand bg-white font-normal text-charcoal"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
