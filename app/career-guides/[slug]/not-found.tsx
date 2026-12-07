import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function CareerGuideNotFound() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />
      <main className="flex flex-grow items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full max-w-lg rounded-xl border border-sand bg-white p-6 text-center shadow-card sm:p-8">
          <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">Career Guides</span>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-charcoal sm:text-3xl">Career guide not found</h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">This guide may have been unpublished or the link may be incorrect.</p>
          <Link href="/career-guides" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Browse career guides</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
