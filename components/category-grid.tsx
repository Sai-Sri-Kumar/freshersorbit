import { PUBLIC_CATEGORIES } from "@/lib/public-listings";

function CategoryIcon({
  icon,
}: {
  icon: (typeof PUBLIC_CATEGORIES)[number]["icon"];
}) {
  const paths = {
    code: "M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4",
    briefcase:
      "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10",
    megaphone:
      "M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z",
    home: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  };

  return (
    <path
      d={paths[icon]}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function CategoryGrid() {
  const categoryHref: Record<string, string> = {
    "it-software": "/?category=it-software#jobs",
    internships: "/?employment_type=internship#jobs",
    "data-analyst": "/?role=data-analyst#jobs",
    remote: "/?remote=true#jobs",
  };

  return (
    <section
      className="border-y border-sand bg-white px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
      aria-labelledby="categories-heading"
      data-purpose="popular-categories"
    >
      <div className="mx-auto max-w-[1200px]">
        {/* Section Header */}
        <div className="mb-4 lg:mb-6">
          <div className="mb-0.5 flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold tracking-wider text-charcoal-muted uppercase">
              Explore Career Pathways
            </span>
          </div>
          <h2
            id="categories-heading"
            className="font-serif text-lg font-medium tracking-tight text-charcoal md:text-2xl lg:text-3xl"
          >
            Popular Categories
          </h2>
        </div>

        {/* 2-col on Mobile, 4-col on Desktop */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4 lg:gap-6">
          {PUBLIC_CATEGORIES.map((category) => (
            <a
              key={category.id}
              href={categoryHref[category.id] ?? "/#jobs"}
              className="group flex flex-col justify-between rounded-xl border border-sand bg-white p-3.5 sm:p-5 shadow-subtle hover:border-forest/50 hover:shadow-paper transition-all"
            >
              <div>
                <div
                  className="mb-2.5 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-sand-light text-forest group-hover:bg-forest group-hover:text-white transition-colors"
                  aria-hidden="true"
                >
                  <svg
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    viewBox="0 0 24 24"
                  >
                    <CategoryIcon icon={category.icon} />
                  </svg>
                </div>
                <h3 className="text-xs sm:text-sm font-semibold text-charcoal leading-tight group-hover:text-forest transition-colors">
                  {category.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[10px] sm:text-xs text-charcoal-muted leading-relaxed">
                  {category.description}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-end text-[11px] font-medium text-forest">
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
