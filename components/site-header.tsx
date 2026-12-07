"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/brand-mark";

type NavLink = {
  href: string;
  label: string;
};

const NAV_LINKS: readonly NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/?employment_type=internship#jobs", label: "Internships" },
  { href: "/?remote=true#jobs", label: "Remote Jobs" },
  { href: "/career-guides", label: "Career Guides" },
];

const POPULAR_SEARCHES = [
  "Software Developer",
  "Frontend Developer",
  "Java Developer",
  "Python Developer",
  "Data Analyst",
  "UI/UX Designer",
  "Software Testing",
  "Internships",
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mobileSearchOpen) mobileInputRef.current?.focus();
  }, [mobileSearchOpen]);

  useEffect(() => {
    function handleOutsidePointer(event: Event) {
      const target = event.target;
      const element = target instanceof Element
        ? target
        : target instanceof Node ? target.parentElement : null;
      if (!element?.closest("[data-header-search]")) {
        setSuggestionsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("click", handleOutsidePointer);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("click", handleOutsidePointer);
    };
  }, []);

  function applySearch(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;

    // This field is only a draft. The applied query remains in the URL and
    // discovery provider after the draft is cleared.
    setDraftQuery("");
    setSuggestionsOpen(false);
    setMobileSearchOpen(false);
    router.push(`/?q=${encodeURIComponent(trimmed)}#jobs`, { scroll: false });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applySearch(draftQuery);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setSuggestionsOpen(false);
      setMobileSearchOpen(false);
    }
  }

  function renderSuggestions() {
    if (!suggestionsOpen) return null;

    const term = draftQuery.trim().toLocaleLowerCase();
    const suggestions = term
      ? POPULAR_SEARCHES.filter((suggestion) => suggestion.toLocaleLowerCase().includes(term))
      : POPULAR_SEARCHES;

    if (suggestions.length === 0) return null;

    return (
      <div
        id="header-search-suggestions"
        className="absolute top-full right-0 left-0 z-50 mt-2 rounded-lg border border-sand bg-white p-3 text-charcoal shadow-card"
      >
        <h2 className="mb-2 px-1 text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
          Popular Searches
        </h2>
        <ul className="flex flex-wrap gap-1.5" aria-label="Popular searches">
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                className="min-h-10 rounded-full border border-sand bg-ivory px-3 py-2 text-xs text-charcoal transition-colors hover:border-sage hover:bg-sage-soft hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                onClick={() => applySearch(suggestion)}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function renderSearchForm(suffix: string, inputRef?: RefObject<HTMLInputElement | null>) {
    const inputId = `global-job-search-${suffix}`;
    return (
      <form
        role="search"
        onSubmit={submitSearch}
        onKeyDown={handleSearchKeyDown}
        className="relative w-full"
        data-header-search
      >
        <label htmlFor={inputId} className="sr-only">Search jobs, skills, and companies</label>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          name="q"
          autoComplete="off"
          value={draftQuery}
          onChange={(event) => setDraftQuery(event.target.value)}
          onFocus={() => setSuggestionsOpen(true)}
          aria-controls="header-search-suggestions"
          placeholder="Search jobs, skills, companies..."
          className="h-10 w-full rounded-full border border-sand bg-white py-2 pl-4 pr-11 text-sm text-charcoal placeholder:text-charcoal-muted/75 transition-colors hover:border-sage focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
        />
        <button
          type="submit"
          aria-label="Search jobs"
          className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-forest transition-colors hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {renderSuggestions()}
      </form>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1460px] items-center justify-between gap-3 px-5 sm:px-8 lg:h-16 lg:gap-5 lg:px-10">
        <Link href="/" className="min-w-0 shrink-0 rounded-md" aria-label="FreshersOrbit homepage">
          <BrandMark showTagline={false} />
        </Link>

        <div className="ml-auto hidden min-w-0 items-center gap-5 lg:flex xl:gap-7">
          <div className="w-[320px] xl:w-[360px]" data-header-search>
            {renderSearchForm("desktop")}
          </div>
          <nav className="flex shrink-0 items-center gap-4 xl:gap-6" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" :
                  link.href.startsWith("/career-guides") ? pathname.startsWith("/career-guides") :
                    false;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`py-1 text-sm transition-colors ${isActive
                    ? "border-b-2 border-forest font-semibold text-forest"
                    : "font-medium text-charcoal-muted hover:text-charcoal"
                    }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:hidden">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-md text-charcoal-muted transition-colors hover:bg-sand/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            aria-expanded={mobileSearchOpen}
            aria-controls="mobile-header-search"
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            onClick={() => setMobileSearchOpen((value) => !value)}
          >
            {mobileSearchOpen ? (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-md text-charcoal-muted transition-colors hover:bg-sand/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-navigation"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileSearchOpen ? (
        <div id="mobile-header-search" className="border-t border-sand px-5 py-3 sm:px-7 lg:hidden">
          <div className="flex w-full items-start gap-2">
            <div className="min-w-0 flex-1" data-header-search>
              {renderSearchForm("desktop")}
            </div>
            <button
              type="button"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-charcoal-muted transition-colors hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              aria-label="Close search panel"
              onClick={() => {
                setMobileSearchOpen(false);
                setSuggestionsOpen(false);
              }}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}

      {menuOpen ? (
        <nav
          id="mobile-primary-navigation"
          className="border-t border-forest-light bg-forest px-4 py-3 text-ivory shadow-elevated lg:hidden"
          aria-label="Mobile Navigation"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" :
                  link.href.startsWith("/career-guides") ? pathname.startsWith("/career-guides") :
                    false;
              return (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className={`flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-forest ${isActive
                      ? "bg-white font-semibold text-forest"
                      : "text-ivory hover:bg-white/10 hover:text-white"
                      }`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
