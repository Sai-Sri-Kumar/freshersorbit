import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />

      <main className="flex flex-grow items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-xl border border-sand bg-white p-6 text-center shadow-card sm:p-8">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">
            404 Error
          </span>
          <h1 className="mb-2 font-serif text-2xl font-medium tracking-tight text-charcoal">
            Page Not Found
          </h1>
          <p className="mb-6 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
            The page you are looking for is not available.
          </p>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-md bg-forest px-6 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-forest-light"
          >
            Return to FreshersOrbit
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
