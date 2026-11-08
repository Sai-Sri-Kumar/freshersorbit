import type { ReactNode } from "react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

type PublicContentPageProps = {
  title: string;
  eyebrow: string;
  introduction: string;
  children: ReactNode;
};

export function PublicContentPage({
  title,
  eyebrow,
  introduction,
  children,
}: PublicContentPageProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-forest"
      >
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" className="flex-grow px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[1200px]">
          <nav aria-label="Breadcrumb" className="mx-auto mb-4 max-w-3xl text-xs text-charcoal-muted">
            <Link href="/" className="font-medium text-forest hover:underline">
              Home
            </Link>
            <span className="px-2" aria-hidden="true">/</span>
            <span aria-current="page">{title}</span>
          </nav>

          <article className="mx-auto max-w-3xl rounded-xl border border-sand bg-white p-5 shadow-card sm:p-8 lg:p-10">
            <header className="mb-8 border-b border-sand pb-6 sm:mb-10 sm:pb-8">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sage">
                {eyebrow}
              </p>
              <h1 className="font-serif text-3xl font-medium leading-tight tracking-tight text-charcoal sm:text-4xl">
                {title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
                {introduction}
              </p>
            </header>

            <div className="space-y-9 text-sm leading-7 text-charcoal sm:text-base">
              {children}
            </div>
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

export function ContentSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>
      <h2
        id={title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
        className="mb-3 font-serif text-xl font-medium leading-snug tracking-tight text-forest sm:text-2xl"
      >
        {title}
      </h2>
      <div className="space-y-3 text-charcoal-muted">{children}</div>
    </section>
  );
}
