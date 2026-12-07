import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CareerGuidesDirectory } from "@/components/career-guides-directory";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchCareerGuideDirectoryDataForPublic } from "@/lib/supabase/career-guides";

export const dynamic = "force-dynamic";

const title = "Career Guides for Early-Career Roles | FreshersOrbit";
const description = "Explore practical career guides for skills, projects, interview preparation, resumes and learning roadmaps for early-career roles.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/career-guides" },
  openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description, url: "/career-guides" },
  twitter: { card: "summary", title, description },
};

export default async function CareerGuidesPage() {
  const { guides, roleFamilies } = await fetchCareerGuideDirectoryDataForPublic();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />
      <main id="main-content" className="flex-grow bg-ivory">
        <section className="bg-forest px-5 py-8 text-ivory sm:px-8 sm:py-10 lg:px-10 lg:py-12">
          <div className="mx-auto w-full max-w-[1375px]">
            <nav aria-label="Breadcrumb" className="mb-5 text-xs text-ivory/80 sm:mb-6 sm:text-sm">
              <Link href="/" className="font-medium text-white underline underline-offset-2 hover:text-ivory">Home</Link>
              <span className="px-2.5" aria-hidden="true">/</span>
              <span aria-current="page">Career Guides</span>
            </nav>
            <header className="max-w-4xl">
              <p className="mb-2 text-[11px] font-medium tracking-wide text-ivory/90 sm:text-xs">Career Guides</p>
              <h1 className="mb-3 max-w-6xl font-serif text-[32px] font-medium leading-[1.12] tracking-tight text-ivory sm:text-4xl lg:text-[52px] lg:leading-[1.12]">
                Explore Career Guides
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-ivory/95 sm:text-base">
                Practical, role-focused guidance for building skills, preparing for interviews and planning your next learning steps.
              </p>
            </header>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1465px] px-5 pb-8 sm:px-8 sm:pb-10 lg:px-10 lg:pb-12">
          <Suspense fallback={<p className="-mt-8 rounded-xl border border-sand bg-white p-4 text-xs text-charcoal-muted shadow-elevated sm:-mt-10 sm:p-5 sm:text-sm">Loading Career Guides…</p>}>
            <CareerGuidesDirectory guides={guides} roleFamilies={roleFamilies} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
