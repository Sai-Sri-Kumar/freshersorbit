import { PUBLIC_CATEGORIES } from "@/lib/public-listings";

type IconName = (typeof PUBLIC_CATEGORIES)[number]["icon"];

function CategoryIcon({ icon }: { icon: IconName }) {
  if (icon === "code") {
    return (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (icon === "briefcase") {
    return (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (icon === "home") {
    return (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  // home / default
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const CATEGORY_ACCENT: Record<string, { bg: string; icon: string; border: string }> = {
  "it-software": { bg: "bg-forest/8", icon: "text-forest", border: "group-hover:border-forest/40" },
  "internships": { bg: "bg-terracotta/8", icon: "text-terracotta", border: "group-hover:border-terracotta/40" },
  "data-analyst": { bg: "bg-sage/15", icon: "text-sage-dark", border: "group-hover:border-sage/50" },
  "remote": { bg: "bg-sand", icon: "text-charcoal", border: "group-hover:border-charcoal/30" },
};

export function CategoryGrid() {
  const categoryHref: Record<string, string> = {
    "it-software": "/?category=it-software#jobs",
    internships: "/?employment_type=internship#jobs",
    "data-analyst": "/?role=data-analyst#jobs",
    remote: "/?remote=true#jobs",
  };

  return (
    <section
      className="border-y border-sand bg-[#f2efe8] px-4 py-8 sm:px-6 lg:px-8 lg:py-12"
      aria-labelledby="categories-heading"
      data-purpose="popular-categories"
    >
      <div className="mx-auto max-w-[1375px]">
        {/* Section header */}
        <div className="mb-6 lg:mb-8">
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-terracotta">
            Explore Career Pathways
          </p>
          <h2
            id="categories-heading" className="font-serif text-3xl font-medium tracking-tight text-forest sm:text-4xl"

          >
            Popular Categories
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-charcoal-muted">
            Browse curated opportunities by role type and work arrangement.
          </p>
        </div>

        {/* 2-col mobile → 4-col desktop */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
          {PUBLIC_CATEGORIES.map((category) => {
            const accent = CATEGORY_ACCENT[category.id] ?? {
              bg: "bg-sand-light",
              icon: "text-charcoal",
              border: "group-hover:border-forest/40",
            };
            return (
              <a
                key={category.id}
                href={categoryHref[category.id] ?? "/#jobs"}
                className={`group flex flex-col justify-between rounded-xl border border-sand border-t-3 border-t-[#C58F7D] bg-white p-4 sm:p-5 shadow-subtle transition-all duration-200 hover:shadow-card ${accent.border}`}
              >
                {/* Icon */}
                <div
                  className={`mb-4 flex h-10 w-10 items-center justify-center rounded-lg ${accent.bg} ${accent.icon} transition-transform duration-200 group-hover:scale-105 group-hover:bg-[#1a2d25] group-hover:text-[#f7f5ef]`}
                  aria-hidden="true"
                >
                  <CategoryIcon icon={category.icon} />
                </div>

                {/* Text */}
                <div className="flex-1">
                  <h3 className="text-sm font-semibold leading-snug text-charcoal group-hover:text-forest transition-colors sm:text-base">
                    {category.title}
                  </h3>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-charcoal-muted sm:text-xs">
                    {category.description}
                  </p>
                </div>

                {/* CTA row */}
                <div className="mt-4 flex items-center gap-1 text-[11px] font-semibold text-forest sm:text-xs">
                  <span>Explore</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
