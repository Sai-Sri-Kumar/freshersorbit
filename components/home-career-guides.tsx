import Link from "next/link";

const HOME_CAREER_GUIDES = [
  {
    role: "Frontend Development",
    title: "Frontend Developer Career Guide",
    slug: "frontend-developer",
    headerColor: "bg-forest",
  },
  {
    role: "Cloud & DevOps",
    title: "AWS Cloud Engineer Career Guide",
    slug: "aws-cloud-engineer-career-guide-for-freshers",
    headerColor: "bg-[#733514]",
  },
  {
    role: "Digital Marketing",
    title: "Digital Marketing Career Guide for Freshers",
    slug: "digital-marketing-career-guide-for-freshers",
    headerColor: "bg-forest",
  },
] as const;

export function HomeCareerGuides() {
  return (
    <section
      aria-labelledby="home-career-guides-heading"
      className="border-y border-sand bg-[#f2efe8] px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8"
      data-purpose="home-career-guides"
    >
      <div className="mx-auto max-w-[1375px]">
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2
              id="home-career-guides-heading"
              className="font-serif text-xl font-medium tracking-tight text-forest sm:text-2xl"
            >
              Career Guides
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
              Practical, role-focused guidance for building skills, preparing for interviews and planning your next learning steps.
            </p>
          </div>
          <Link
            href="/career-guides"
            className="inline-flex min-h-9 shrink-0 items-center self-start rounded-md border border-forest/40 px-3 py-2 text-xs font-medium text-forest transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:self-auto"
          >
            View all Career Guides
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {HOME_CAREER_GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={`/career-guides/${encodeURIComponent(guide.slug)}`}
              className="group block cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <article className="flex min-h-[150px] flex-col overflow-hidden rounded-2xl border border-sand bg-[#fdfbf7] transition-colors group-hover:border-forest/40">
                <div className={`${guide.headerColor} flex min-h-17 items-center px-5 py-3 text-white sm:px-6`}>
                  <p className="font-serif text-base font-semibold leading-snug sm:text-xl">{guide.role}</p>
                </div>
                <div className="flex flex-1 flex-col items-start px-5 py-5 sm:px-6 sm:py-6">
                  <h3 className="font-serif text-base font-semibold leading-snug text-forest sm:text-lg">
                    {guide.title}
                  </h3>
                  <span className="mt-4 inline-flex min-h-10 items-center text-sm font-medium text-forest underline decoration-1 underline-offset-2 group-hover:text-forest-light">
                    Read guide <span className="ml-1" aria-hidden="true">→</span>
                  </span>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
