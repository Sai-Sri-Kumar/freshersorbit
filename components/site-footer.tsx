import { BrandMark } from "@/components/brand-mark";

const FOOTER_LINKS = [
  { href: "#editorial-standards", label: "Editorial mission" },
  { href: "#editorial-standards", label: "Verification standards" },
] as const;

const UNPUBLISHED = [
  "Privacy policy",
  "Terms of service",
  "Report incorrect listing",
  "Corrections policy",
] as const;

export function SiteFooter() {
  return (
    <footer
      id="about"
      className="border-t border-sand bg-ivory px-4 pt-7 pb-10 text-charcoal sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-5 max-w-xl">
          <div className="mb-2">
            <BrandMark showTagline={false} size="sm" />
          </div>
          <p className="text-xs leading-relaxed text-charcoal-muted">
            An independent directory for Indian engineering, MCA and degree
            freshers. Live vacancies are not published on this homepage preview.
          </p>
        </div>
        <div className="mb-5 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-sand pt-4 sm:grid-cols-2 md:grid-cols-3">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="flex h-10 items-center text-xs font-medium text-charcoal hover:text-forest"
            >
              {link.label}
            </a>
          ))}
          {UNPUBLISHED.map((label) => (
            <p
              key={label}
              className="flex h-10 items-center text-xs font-medium text-charcoal-muted"
            >
              {label}
              <span className="ml-2 text-[10px] font-normal">Not published</span>
            </p>
          ))}
        </div>
        <div className="space-y-1.5 border-t border-sand pt-4 text-[10px] leading-normal text-charcoal-muted">
          <p>
            FreshersOrbit is an independent publication. We are not affiliated
            with, sponsored by, or endorsed by employers referenced in sample
            layouts.
          </p>
          <p>
            This page is an interface preview. Sample cards do not represent
            open roles, compensation or closing dates.
          </p>
          <p>© 2026 FreshersOrbit.</p>
        </div>
      </div>
    </footer>
  );
}
