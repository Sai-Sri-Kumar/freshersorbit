"use client";

import { useEffect, useState } from "react";

export type NavItem = {
  id: string;
  number: string;
  title: string;
};

export function CareerGuideToc({ items }: { items: NavItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          visibleEntries.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveId(visibleEntries[0].target.id);
        }
      },
      {
        rootMargin: "-90px 0px -55% 0px",
        threshold: [0, 0.2, 0.5],
      },
    );

    items.forEach((item) => {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Table of contents"
      className="max-h-[calc(100vh-6rem)] overflow-y-auto rounded-xl border border-sand bg-white p-4 shadow-subtle sm:p-5"
    >
      <div className="mb-3.5 flex items-center justify-between border-b border-sand pb-3">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-charcoal">
          On this page
        </h3>
        <span className="font-mono text-[11px] text-charcoal-muted">
          {items.length} sections
        </span>
      </div>
      <ul className="space-y-1 text-sm">
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

                  const section = document.getElementById(item.id);
                  if (!section) return;

                  event.preventDefault();
                  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                  section.scrollIntoView({
                    behavior: prefersReducedMotion ? "auto" : "smooth",
                    block: "start",
                  });
                  window.history.pushState(null, "", `#${item.id}`);
                  setActiveId(item.id);
                }}
                className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                  isActive
                    ? "bg-sage-soft/70 font-semibold text-forest"
                    : "text-charcoal-muted hover:bg-sand-light hover:text-charcoal"
                }`}
              >
                <span
                  className={`font-mono text-xs ${
                    isActive ? "text-forest font-semibold" : "text-charcoal-muted/80 group-hover:text-charcoal"
                  }`}
                >
                  {item.number}
                </span>
                <span className="truncate">{item.title}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
