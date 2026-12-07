"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JobCard } from "@/components/job-card";
import type { PublicListing } from "@/lib/public-listings";

export function RelatedJobsCarousel({ jobs }: { jobs: PublicListing[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateScrollControls = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanScrollPrevious(track.scrollLeft > 1);
    setCanScrollNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateScrollControls();
    track.addEventListener("scroll", updateScrollControls, { passive: true });
    window.addEventListener("resize", updateScrollControls);
    return () => {
      track.removeEventListener("scroll", updateScrollControls);
      window.removeEventListener("resize", updateScrollControls);
    };
  }, [jobs.length, updateScrollControls]);

  const scrollOneCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    const firstCard = track?.firstElementChild;
    if (!track || !(firstCard instanceof HTMLElement)) return;

    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  };

  return (
    <div>
      <div className="mb-3 flex justify-end gap-2" role="group" aria-label="Related jobs carousel controls">
        <button
          type="button"
          onClick={() => scrollOneCard(-1)}
          disabled={!canScrollPrevious}
          aria-label="Show previous related jobs"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-forest transition-colors hover:bg-sand-light disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => scrollOneCard(1)}
          disabled={!canScrollNext}
          aria-label="Show next related jobs"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-forest transition-colors hover:bg-sand-light disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <ul
        ref={trackRef}
        tabIndex={0}
        aria-label="Eligible jobs related to this career guide"
        onScroll={updateScrollControls}
        className="flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        {jobs.map((job) => (
          <li
            key={job.id}
            className="flex min-w-0 shrink-0 snap-start basis-[88%] sm:basis-[calc(50%_-_0.5rem)] lg:basis-[calc(33.333333%_-_0.666667rem)]"
          >
            <div className="h-full w-full [&>article]:h-full">
              <JobCard listing={job} wrapContent />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
