import { MessageCircle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SOCIAL_LINKS } from "@/lib/social-links";

const LOCATION_LINKS = [
  { href: "/?location=hyderabad#jobs", label: "Jobs in Hyderabad" },
  { href: "/?location=bengaluru#jobs", label: "Jobs in Bengaluru" },
  { href: "/?location=chennai#jobs", label: "Jobs in Chennai" },
  { href: "/?location=pune#jobs", label: "Jobs in Pune" },
  { href: "/?remote=true#jobs", label: "Remote Jobs" },
  { href: "/?location=vijayawada#jobs", label: "Jobs in Vijayawada" },
] as const;

const ROLE_LINKS = [
  { href: "/?role=frontend#jobs", label: "Frontend Developer Jobs" },
  { href: "/?role=data-analyst#jobs", label: "Data Analyst Jobs" },
  { href: "/?role=python-backend#jobs", label: "Python Developer Jobs" },
  { href: "/?role=java-backend#jobs", label: "Java Developer Jobs" },
  { href: "/?role=ui-ux#jobs", label: "UI/UX Designer Jobs" },
  { href: "/?role=software-testing#jobs", label: "Software Testing Jobs" },
] as const;

const INFORMATION_LINKS = [
  { href: "/career-guides", label: "Career Guides" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms-and-conditions", label: "Terms and Conditions" },
] as const;

function FooterLinkList({
  links,
  className = "",
}: {
  links: ReadonlyArray<{ href: string; label: string }>;
  className?: string;
}) {
  return (
    <ul className={className}>
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            className="inline-flex min-h-10 max-w-full items-center py-2 text-sm text-sage-soft transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FooterSocialLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-sage-soft transition-colors hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      {children}
    </a>
  );
}

export function SiteFooter() {
  return (
    <footer id="about" data-purpose="main-footer" className="text-white">
      <section aria-labelledby="footer-explore-heading" className="bg-forest px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-[1375px]">
          <div className="mb-8 max-w-xl sm:mb-10">
            <h2 id="footer-explore-heading" className="font-serif text-2xl font-medium tracking-tight text-white sm:text-3xl">
              Explore Opportunities
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-sage-soft">
              Discover opportunities by location and role.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:gap-16">
            <nav aria-labelledby="footer-locations-heading" className="min-w-0">
              <h3 id="footer-locations-heading" className="border-b border-white/20 pb-3 text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Jobs by Location
              </h3>
              <FooterLinkList links={LOCATION_LINKS} className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2" />
            </nav>

            <nav aria-labelledby="footer-roles-heading" className="min-w-0">
              <h3 id="footer-roles-heading" className="border-b border-white/20 pb-3 text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Jobs by Role
              </h3>
              <FooterLinkList links={ROLE_LINKS} className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2" />
            </nav>
          </div>
        </div>
      </section>

      <section aria-label="Company information and social links" className="bg-[#192B23] px-4 py-9 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto max-w-[1375px]">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.25fr_1fr_1fr] md:gap-10 lg:gap-16">
            <div className="min-w-0">
              <Link
                href="/"
                aria-label="FreshersOrbit homepage"
                className="inline-flex min-h-10 items-center font-sans text-lg font-semibold tracking-tight text-white transition-colors hover:text-sage-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                FreshersOrbit
              </Link>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-sage-soft/80">
                Helping freshers discover their next opportunity.
              </p>
            </div>

            <nav aria-labelledby="footer-information-heading" className="min-w-0">
              <h3 id="footer-information-heading" className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Quick Links
              </h3>
              <FooterLinkList links={INFORMATION_LINKS} className="grid grid-cols-2 gap-x-4" />
            </nav>

            <div className="min-w-0">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-white">
                Social
              </h3>
              <ul aria-label="Social media" className="flex items-center gap-3">
                <li>
                  <FooterSocialLink href={SOCIAL_LINKS.whatsapp} label="WhatsApp">
                    <MessageCircle aria-hidden="true" className="h-5 w-5" strokeWidth={1.7} />
                  </FooterSocialLink>
                </li>
                <li>
                  <FooterSocialLink href={SOCIAL_LINKS.linkedin} label="LinkedIn">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                      <path d="M5.2 8.3H2.4V21h2.8V8.3ZM3.8 6.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM21.6 13.7c0-3.8-2-5.6-4.7-5.6a4.1 4.1 0 0 0-3.7 2v-1.8H10.4V21h2.8v-6.3c0-1.7.3-3.4 2.5-3.4s2.3 2 2.3 3.5V21h2.8l.8-7.3Z" />
                    </svg>
                  </FooterSocialLink>
                </li>
                <li>
                  <FooterSocialLink href={SOCIAL_LINKS.instagram} label="Instagram">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.7" r=".8" fill="currentColor" stroke="none" />
                    </svg>
                  </FooterSocialLink>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-5 sm:mt-9 sm:pt-6">
            <p className="max-w-4xl text-xs leading-relaxed text-sage-soft/75">
              <span className="font-semibold text-sage-soft">Public Notice:</span> FreshersOrbit is an independent publication indexing public job notifications and campus hiring drives across India. We never solicit placement fees, application handling charges, or refundable security deposits. Verify official domain credentials before submitting personal information on an external application site.
            </p>
            <p className="mt-4 text-xs text-sage-soft/70">
              © 2026 FreshersOrbit. All rights reserved.
            </p>
          </div>
        </div>
      </section>
    </footer>
  );
}
