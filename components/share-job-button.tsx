"use client";

type Props = { title: string; company: string };

export function ShareJobButton({ title, company }: Props) {
  async function shareJob() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title, text: `${title} at ${company}`, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(url).catch(() => undefined);
  }

  return (
    <button
      type="button"
      onClick={shareJob}
      aria-label="Share job"
      title="Share job"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-sand bg-sand-light text-charcoal transition-all duration-150 ease-out hover:-translate-y-0.5 hover:bg-sand active:translate-y-0 sm:h-12 sm:w-12"
    >
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 9V5l7 7-7 7v-4c-5 0-8 2-10 5 1-7 4-10 10-11Z" />
      </svg>
    </button>
  );
}
