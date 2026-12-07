"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { AdminLogoutButton } from "@/components/admin-logout-button";

interface AdminSidebarProps {
  userEmail?: string;
  unverifiedCount?: number;
}

export function AdminSidebar({ userEmail, unverifiedCount = 0 }: AdminSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    {
      label: "Overview",
      href: "/admin",
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
        </svg>
      ),
      active: pathname === "/admin",
    },
    {
      label: "All Jobs",
      href: "/admin/jobs",
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      active: pathname.startsWith("/admin/jobs") && !pathname.includes("/create"),
    },
    {
      label: "Career Guides",
      href: "/admin/career-guides",
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5.5A2.5 2.5 0 016.5 3H20v16H6.5A2.5 2.5 0 014 16.5v-11zm0 0V18a3 3 0 013-3h13M8 7h8M8 10h8" />
        </svg>
      ),
      active: pathname.startsWith("/admin/career-guides"),
    },
    {
      label: "Role Families",
      href: "/admin/role-families",
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h10M4 18h7m7-6v6m-3-3h6" />
        </svg>
      ),
      active: pathname.startsWith("/admin/role-families"),
    },
    {
      label: "Create Job",
      href: "/admin/jobs/create",
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      active: pathname === "/admin/jobs/create",
    },
    {
      label: "Verification Queue",
      href: "/admin/verification-queue",
      badge: unverifiedCount > 0 ? unverifiedCount : undefined,
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      active: pathname.startsWith("/admin/verification"),
    },
    {
      label: "Expiry Management",
      href: "/admin/expiry-management",
      icon: (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      active: pathname.startsWith("/admin/expiry"),
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-sand bg-white">
          <Link href="/admin" className="flex items-baseline gap-1.5 group">
            <span className="font-serif text-lg font-bold tracking-tight text-forest group-hover:text-forest-dark transition-colors">
              FreshersOrbit
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
              CMS
            </span>
          </Link>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sand-light text-charcoal-muted border border-sand">
            v2.4
          </span>
        </div>

        {/* Primary Action Button */}
        <div className="p-4">
          <Link
            href="/admin/jobs/create"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded bg-forest text-white font-sans text-xs font-semibold hover:bg-forest-dark transition-colors shadow-paper"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Create Job Dispatch</span>
          </Link>
        </div>

        {/* Navigation Sections */}
        <nav className="flex flex-col gap-1 px-4 py-2" aria-label="Admin Navigation">
          <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
            Core Repository
          </div>
          {navLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3 py-2 rounded text-xs transition-colors ${
                item.active
                  ? "bg-forest text-white font-semibold shadow-subtle"
                  : "text-charcoal hover:bg-sand-light hover:text-charcoal-dark font-medium"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={item.active ? "text-sand-light" : "text-charcoal-muted"}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </div>
              {item.badge != null && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    item.active
                      ? "bg-white text-forest"
                      : "bg-terracotta-soft text-terracotta-dark"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          ))}

          <div className="px-2 pt-6 pb-1 text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
            External Links
          </div>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded text-xs text-charcoal hover:bg-sand-light transition-colors font-medium"
          >
            <div className="flex items-center gap-2.5">
              <svg className="h-4 w-4 text-charcoal-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              <span>Public Directory</span>
            </div>
            <span className="text-[10px] text-charcoal-muted">↗</span>
          </Link>
        </nav>
      </div>

      {/* Operator Footer & Logout */}
      <div className="p-4 border-t border-sand bg-sand-light/50">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-forest text-white flex items-center justify-center font-bold text-xs shrink-0">
              {userEmail ? userEmail.charAt(0).toUpperCase() : "A"}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-charcoal truncate" title={userEmail || "Admin Desk"}>
                {userEmail || "Admin Desk"}
              </span>
              <span className="text-[10px] text-sage font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                Verified Admin
              </span>
            </div>
          </div>
          <AdminLogoutButton variant="compact" />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-white border-r border-sand z-30 flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Top Header with Hamburger */}
      <div className="lg:hidden sticky top-0 z-40 bg-white border-b border-sand px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded text-charcoal hover:bg-sand-light transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
          <span className="font-serif text-base font-bold text-forest">FreshersOrbit CMS</span>
        </div>
        <div className="flex items-center gap-2">
          <AdminLogoutButton variant="compact" />
        </div>
      </div>

      {/* Mobile Drawer Backdrop & Container */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80%] bg-white h-full shadow-elevated flex flex-col z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

