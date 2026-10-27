type BrandMarkProps = {
  size?: "sm" | "md";
  showTagline?: boolean;
};

export function BrandMark({ size = "md", showTagline = true }: BrandMarkProps) {
  const box = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        className={`${box} flex shrink-0 items-center justify-center rounded-md bg-forest text-white shadow-subtle`}
        aria-hidden="true"
      >
        <svg
          className={`${icon} text-sage-soft`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <circle
            cx="12"
            cy="12"
            r="7"
            strokeDasharray="24 6"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <circle cx="12" cy="12" fill="currentColor" r="2.2" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[17px] leading-tight font-semibold tracking-tight text-charcoal">
          Freshers<span className="font-bold text-forest">Orbit</span>
        </span>
        {showTagline ? (
          <span className="text-[10px] leading-none font-normal tracking-wide text-charcoal-muted">
            Curated IT jobs & internships
          </span>
        ) : null}
      </span>
    </span>
  );
}
