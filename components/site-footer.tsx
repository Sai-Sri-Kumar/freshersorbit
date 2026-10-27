import { BrandMark } from "@/components/brand-mark";

const CATEGORY_LINKS = [
  { href: "#jobs", label: "IT & Software Roles" },
  { href: "#jobs", label: "Summer & Winter Internships" },
  { href: "#jobs", label: "Off-Campus Mega Drives" },
  { href: "#jobs", label: "Core Engineering Openings" },
  { href: "#guides", label: "Interview & Aptitude Guides" },
] as const;

const STANDARDS_LINKS = [
  { href: "#editorial-standards", label: "Verification Methodology" },
  { href: "#editorial-standards", label: "Eligibility Criteria Standards" },
  { href: "#editorial-standards", label: "Zero Fee & Anti-Fraud Pledge" },
  { href: "#editorial-standards", label: "Corrections & Updates Policy" },
  { href: "#editorial-standards", label: "Recruiter Guidelines" },
] as const;

const TRUST_LINKS = [
  { href: "#about", label: "Terms of Service" },
  { href: "#about", label: "Privacy Policy" },
  { href: "#about", label: "Report Malpractice / Inaccurate Listing" },
  { href: "#about", label: "About the Publication" },
  { href: "#about", label: "Editorial Board & Contact" },
] as const;

export function SiteFooter() {
  return (
    <footer
      id="about"
      className="border-t border-sand bg-ivory px-4 pt-8 pb-10 text-charcoal sm:px-6 lg:px-8 lg:pt-12"
      data-purpose="main-footer"
    >
      <div className="mx-auto max-w-[1200px]">
        {/* Desktop 4-column, Mobile Stacked/2-column */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-8 pb-8">
          {/* Column 1: Brand & Publication Metadata */}
          <div className="space-y-3">
            <BrandMark showTagline={false} size="sm" edition="India" />
            <p className="text-xs text-charcoal-muted leading-relaxed">
              An editorial broadsheet curated for emerging talent, university graduates, and
              early-career jobseekers across India. Diligently verified, noise-free recruitment dispatching.
            </p>
            <div className="flex items-center gap-2 pt-1 text-[10px]">
              <span className="rounded bg-sand-light border border-sand px-2 py-0.5 font-medium text-forest">
                Est. 2026
              </span>
              <span className="rounded bg-sand-light border border-sand px-2 py-0.5 font-medium text-charcoal-muted">
                Pan-India Edition
              </span>
            </div>
          </div>

          {/* Column 2: Categories */}
          <div className="space-y-2.5">
            <h3 className="border-b border-sand pb-1 text-xs font-semibold uppercase tracking-wider text-charcoal">
              Categories
            </h3>
            <ul className="space-y-1.5 text-xs text-charcoal-muted">
              {CATEGORY_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="hover:text-forest transition-colors py-0.5 inline-block"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Editorial Standards */}
          <div className="space-y-2.5">
            <h3 className="border-b border-sand pb-1 text-xs font-semibold uppercase tracking-wider text-charcoal">
              Editorial Standards
            </h3>
            <ul className="space-y-1.5 text-xs text-charcoal-muted">
              {STANDARDS_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="hover:text-forest transition-colors py-0.5 inline-block"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Trust & Governance */}
          <div className="space-y-2.5">
            <h3 className="border-b border-sand pb-1 text-xs font-semibold uppercase tracking-wider text-charcoal">
              Trust &amp; Governance
            </h3>
            <ul className="space-y-1.5 text-xs text-charcoal-muted">
              {TRUST_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="hover:text-forest transition-colors py-0.5 inline-block"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Copyright Disclaimer */}
        <div className="border-t border-sand pt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-[10px] text-charcoal-muted leading-normal">
          <p className="max-w-2xl">
            <strong className="font-semibold text-charcoal">Public Notice:</strong> FreshersOrbit is an
            independent publication indexing public job notifications and campus hiring drives across India.
            We never solicit placement fees, application handling charges, or refundable security deposits.
            Verify official domain credentials before submitting personal transcripts.
          </p>
          <p className="whitespace-nowrap shrink-0">
            © 2026 FreshersOrbit India. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
