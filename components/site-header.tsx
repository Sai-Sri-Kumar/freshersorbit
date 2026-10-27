"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { BrandMark } from "@/components/brand-mark";

type NavLink = {
  href: string;
  label: string;
  active?: boolean;
};

const NAV_LINKS: readonly NavLink[] = [
  { href: "#", label: "Home", active: true },
  { href: "#jobs", label: "IT & Software" },
  { href: "#jobs", label: "Internships" },
  { href: "#jobs", label: "Off-Campus Drives" },
  { href: "#guides", label: "Career Guides" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 lg:h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="min-w-0 rounded-md"
          aria-label="FreshersOrbit homepage"
        >
          <BrandMark edition="Gazette" />
        </Link>

        {/* Desktop Primary Navigation */}
        <nav
          className="hidden min-w-0 items-center gap-6 lg:flex"
          aria-label="Primary"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={`text-sm transition-colors py-1 ${
                link.active
                  ? "border-b-2 border-forest font-semibold text-forest"
                  : "font-medium text-charcoal-muted hover:text-charcoal"
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Header Right Actions */}
        <div className="flex shrink-0 items-center gap-2.5">
          {/* Desktop WhatsApp Action & User Avatar */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href="#community"
              className="inline-flex items-center rounded-md border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-charcoal shadow-paper hover:border-charcoal hover:text-forest transition-all"
            >
              Join WhatsApp Digest
            </a>
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-white shadow-subtle"
              aria-label="Editorial account"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
          </div>

          {/* Mobile Search Jump */}
          <a
            href="#search"
            className="flex h-9 w-9 items-center justify-center rounded-md text-charcoal-muted hover:bg-sand/60 hover:text-charcoal lg:hidden"
            aria-label="Jump to search"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>

          {/* Mobile Navigation Drawer Toggle */}
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-md text-charcoal-muted hover:bg-sand/60 hover:text-charcoal lg:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M6 6l12 12M18 6L6 18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M4 6h16M4 12h16M4 18h16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {open ? (
        <nav
          id={menuId}
          className="border-t border-sand bg-ivory px-4 py-3 lg:hidden"
          aria-label="Mobile Navigation"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className={`flex min-h-10 items-center rounded-md px-3 text-sm font-medium ${
                    link.active
                      ? "bg-sage-soft text-forest font-semibold"
                      : "text-charcoal hover:bg-sand/60 hover:text-forest"
                  }`}
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="pt-2 sm:hidden border-t border-sand mt-1">
              <a
                href="#community"
                className="flex min-h-10 items-center justify-center rounded-md bg-forest text-white text-xs font-semibold px-3"
                onClick={() => setOpen(false)}
              >
                Join WhatsApp Digest
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
