import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CareerGuideContent, getCareerGuidePracticalSection } from "@/components/career-guide-content";
import { CareerGuideToc, type NavItem } from "@/components/career-guide-toc";
import { RelatedJobsCarousel } from "@/components/related-jobs-carousel";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  fetchPublishedCareerGuideBySlug,
  fetchPublishedCareerGuidesForRoleFamily,
} from "@/lib/supabase/career-guides";
import { fetchPublicJobsForRoleFamily } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };
const getPublishedGuide = cache(fetchPublishedCareerGuideBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);
  if (!guide) {
    const title = "Career Guide Not Found | FreshersOrbit";
    const description = "The requested career guide is unavailable.";
    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description },
      twitter: { card: "summary", title, description },
    };
  }

  const title = guide.meta_title?.trim() || `${guide.title} Career Guide | FreshersOrbit`;
  const description = guide.meta_description?.trim() || guide.short_description;
  const canonical = `/career-guides/${encodeURIComponent(guide.slug)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: "article", siteName: "FreshersOrbit", locale: "en_IN", title, description, url: canonical },
    twitter: { card: "summary", title, description },
  };
}

function roleLabel(roleFamily: string) {
  return roleFamily
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function CareerGuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);
  if (!guide) notFound();

  const [relatedJobs, relatedGuides] = await Promise.all([
    guide.role_family_id
      ? fetchPublicJobsForRoleFamily(guide.role_family_id)
      : Promise.resolve([]),
    guide.role_family_id
      ? fetchPublishedCareerGuidesForRoleFamily(guide.role_family_id, guide.id)
      : Promise.resolve([]),
  ]);

  // Compute active TOC items based on guide content
  const content = guide.content;
  const practicalSection = getCareerGuidePracticalSection(content);
  const tocItems: NavItem[] = [];

  if (
    content.role_overview?.introduction?.trim()
    || content.role_overview?.subsections.some((subsection) => subsection.title.trim() && subsection.description.trim())
  ) {
    tocItems.push({ id: "role-overview", number: "01", title: "Role Overview" });
  }
  if (
    content.skills_required?.some((group) => group.category.trim() && group.skills.some((skill) => skill.trim())) ||
    content.programming_languages_and_tools?.languages?.length ||
    content.programming_languages_and_tools?.tools?.length ||
    content.core_concepts?.length
  ) {
    tocItems.push({ id: "skills", number: "02", title: "Skills You Need" });
  }
  if (practicalSection) {
    tocItems.push({ id: practicalSection.id, number: "03", title: practicalSection.title });
  }
  if (content.interview_checklist?.length) {
    tocItems.push({ id: "interview-checklist", number: "04", title: "Interview Checklist" });
  }
  if (content.resume_preparation?.length) {
    tocItems.push({ id: "resume-preparation", number: "05", title: "Resume Preparation" });
  }
  if (content.learning_roadmap?.length) {
    tocItems.push({ id: "learning-roadmap", number: "06", title: "Learning Roadmap" });
  }
  if (content.interview_preparation?.length || content.interview_questions?.length) {
    tocItems.push({ id: "interview-preparation", number: "07", title: "Interview Preparation" });
  }
  if (content.recommended_resources?.length) {
    tocItems.push({ id: "recommended-resources", number: "08", title: "Learning Resources" });
  }
  if (
    content.career_growth?.introduction?.trim() ||
    content.career_growth?.paths?.length ||
    content.career_growth?.quick_advice?.trim()
  ) {
    tocItems.push({ id: "career-growth", number: "09", title: "Career Growth" });
  }
  if (content.final_advice?.trim()) {
    tocItems.push({ id: "final-advice", number: "10", title: "Final Advice" });
  }

  const roleName = roleLabel(guide.role_family);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />

      {/* Hero Section — Enhanced typography, prominence & Stitch button styling */}
      <section className="border-b border-forest-dark bg-forest py-7 text-ivory sm:py-10 lg:py-12">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left Column: Breadcrumb, badges, heading, description, CTAs */}
            <div className="flex flex-col gap-5 lg:col-span-7">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-sans text-ivory/80">
                <Link href="/" className="font-medium text-ivory hover:underline">
                  Home
                </Link>
                <span aria-hidden="true" className="select-none text-ivory/60">/</span>
                <Link href="/career-guides" className="font-medium text-ivory hover:underline">
                  Career Guides
                </Link>
                <span aria-hidden="true" className="select-none text-ivory/60">/</span>
                <span aria-current="page" className="truncate font-semibold text-ivory">
                  {roleName}
                </span>
              </nav>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-terracotta-soft px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-terracotta-dark">
                  CAREER GUIDE
                </span>
                <span className="inline-flex items-center rounded-full bg-sage-soft px-3.5 py-1 text-xs font-semibold text-forest">
                  {roleName}
                </span>
                <span className="inline-flex items-center rounded-full border border-ivory/40 bg-transparent px-3 py-1 text-xs font-medium text-ivory">
                  Freshers &amp; Final-Year Students
                </span>
              </div>

              <h1 className="font-serif text-4xl font-bold leading-[1.12] tracking-[-0.02em] text-ivory sm:text-5xl lg:text-[3.25rem]">
                {guide.title}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-ivory/90 sm:text-lg">
                {guide.short_description}
              </p>

              {/* Action Buttons: High-impact styling per Stitch reference */}
              <div className="flex flex-col items-stretch gap-3 pt-2 sm:flex-row sm:items-center sm:gap-4">
                <a
                  href="#learning-roadmap"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-ivory px-6 py-3.5 text-sm font-semibold text-forest shadow-subtle transition-all duration-150 hover:bg-white hover:shadow-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-ivory sm:w-auto"
                >
                  <span className="sm:hidden">Explore</span>
                  <span className="hidden sm:inline">Explore Career Roadmap</span>
                </a>
                <a
                  href="#interview-checklist"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-ivory/70 bg-transparent px-6 py-3.5 text-sm font-semibold text-ivory shadow-subtle transition-all duration-150 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ivory sm:w-auto"
                >
                  Start Preparing
                </a>
              </div>
            </div>

            {/* Right Column: Tasteful Editorial Playbook Card */}
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="w-full max-w-sm rounded-xl border border-sand bg-ivory p-6 shadow-card">
                <div className="flex items-center gap-3 border-b border-sand pb-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest text-lg text-white font-serif font-bold shadow-subtle">
                    FO
                  </div>
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                      FreshersOrbit Playbook
                    </p>
                    <h2 className="font-serif text-base font-semibold text-charcoal">Role Playbook</h2>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                  <div className="flex items-center justify-between rounded-lg bg-white p-3 border border-sand/70">
                    <span className="font-medium text-charcoal">Role Pathway</span>
                    <span className="font-mono text-forest font-semibold">{roleName}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-3 border border-sand/70">
                    <span className="font-medium text-charcoal">Interactive Topics</span>
                    <span className="font-mono text-forest font-semibold">
                      {content.interview_checklist?.length ?? 0} Checklist Items
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-3 border border-sand/70">
                    <span className="font-medium text-charcoal">Curated Resources</span>
                    <span className="font-mono text-forest font-semibold">
                      {content.recommended_resources?.length ?? 0} Materials
                    </span>
                  </div>
                </div>

                <div className="mt-5 rounded-lg bg-sage-light/70 p-3 text-center text-xs leading-normal text-forest font-medium">
                  Follow step-by-step to build resume-ready projects and ace entry-level interviews.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Layout: Two Columns on desktop (Sticky TOC on the LEFT, Content on the RIGHT) */}
      <main id="main-content" className="flex-grow px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[1360px]">
          {/* Mobile TOC collapsible / compact block */}
          <div className="mb-8 lg:hidden">
            <CareerGuideToc items={tocItems} />
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: Sticky Table of Contents on Desktop (Moved to Left) */}
            <aside className="hidden lg:col-span-3 lg:block self-start sticky top-20">
              <CareerGuideToc items={tocItems} />
            </aside>

            {/* Right: Main Guide Content (Larger share of desktop width) */}
            <article className="min-w-0 lg:col-span-9">
              <CareerGuideContent guide={guide} />
            </article>
          </div>

          {/* Related Jobs Section */}
          <section className="mt-14 sm:mt-16" aria-labelledby="related-jobs-heading">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sage">
                  Explore opportunities
                </p>
                <h2
                  id="related-jobs-heading"
                  className="mt-1 font-serif text-2xl font-bold tracking-tight text-forest sm:text-3xl"
                >
                  Related Job Opportunities
                </h2>
              </div>
              {relatedJobs.length ? (
                <Link
                  href={guide.role_family_id ? `/?role=${encodeURIComponent(guide.role_family_id)}#jobs` : "/#jobs"}
                  className="inline-flex min-h-10 items-center text-sm font-semibold text-forest hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
                >
                  Browse all jobs <span className="ml-2" aria-hidden="true">→</span>
                </Link>
              ) : null}
            </div>
            {relatedJobs.length ? (
              <RelatedJobsCarousel jobs={relatedJobs} />
            ) : (
              <p className="rounded-xl border border-sand bg-white p-5 text-sm leading-6 text-charcoal-muted sm:p-6">
                There are no currently eligible jobs linked to this guide.
              </p>
            )}
          </section>

          {/* Related Career Guides Section */}
          {relatedGuides.length ? (
            <section className="mt-12 sm:mt-16" aria-labelledby="related-guides-heading">
              <div className="mb-6">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sage">
                  Explore more roles
                </p>
                <h2
                  id="related-guides-heading"
                  className="mt-1 font-serif text-2xl font-bold tracking-tight text-forest sm:text-3xl"
                >
                  Related Career Guides
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {relatedGuides.map((relGuide) => (
                  <Link
                    key={relGuide.id}
                    href={`/career-guides/${relGuide.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-sand bg-white p-5 shadow-card transition-all duration-150 hover:border-forest/40 hover:shadow-paper"
                  >
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                        {roleLabel(relGuide.role_family)}
                      </p>
                      <h3 className="mt-1.5 font-serif text-lg font-bold text-charcoal group-hover:text-forest">
                        {relGuide.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-charcoal-muted">
                        {relGuide.short_description}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-sand text-xs font-semibold text-forest group-hover:underline">
                      Read guide →
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
