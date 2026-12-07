"use client";

import { useState } from "react";
import { CareerGuideMarkdown } from "@/components/career-guide-markdown";

export function InteractiveChecklist({ items }: { items: string[] }) {
  const [checkedIndices, setCheckedIndices] = useState<Set<number>>(() => new Set());

  const toggle = (index: number) => {
    setCheckedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const total = items.length;
  const completed = checkedIndices.size;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Interactive Progress Bar & Summary */}
      <div className="rounded-xl border border-sand bg-ivory/90 p-5 sm:p-6 shadow-subtle">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
              04 / Preparation Tracker
            </span>
            <h3 className="mt-1 font-serif text-lg font-semibold text-charcoal sm:text-xl">
              Track Your Interview Readiness
            </h3>
            <p className="mt-1 text-xs text-charcoal-muted sm:text-sm">
              {completed} of {total} topics completed – {percentage}%
            </p>
          </div>
          <div className="flex items-baseline gap-1 text-left sm:text-right">
            <span className="font-serif text-3xl font-bold tracking-tight text-forest sm:text-4xl tabular-nums">
              {percentage}%
            </span>
            <span className="text-xs font-semibold uppercase text-charcoal-muted">Ready</span>
          </div>
        </div>

        {/* Horizontal Progress Bar */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-sand">
          <div
            className="h-full rounded-full bg-forest transition-all duration-300 ease-out"
            style={{ width: `${percentage}%` }}
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {/* Checklist items in a responsive grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item, index) => {
          const isChecked = checkedIndices.has(index);
          return (
            <label
              key={`${index}-${item}`}
              className={`group flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-all duration-150 ${isChecked
                ? "border-forest/40 bg-sage-soft/30 shadow-subtle"
                : "border-sand bg-white hover:border-forest/25 hover:bg-sand-surface shadow-subtle"
                }`}
            >
              <div className="pt-0.5">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(index)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-sand bg-white transition-all duration-200 peer-checked:border-forest peer-checked:bg-forest peer-focus-visible:ring-2 peer-focus-visible:ring-forest peer-focus-visible:ring-offset-2"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className={`h-3.5 w-3.5 text-white transition-opacity ${isChecked ? "opacity-100" : "opacity-0"
                      }`}
                  >
                    <path
                      d="M4 10.5L8 14L16 6"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span
                  className={`text-sm leading-snug font-medium transition-colors ${isChecked
                    ? "text-forest line-through opacity-80"
                    : "text-charcoal group-hover:text-forest"
                    }`}
                >
                  <CareerGuideMarkdown inline>{item}</CareerGuideMarkdown>
                </span>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
