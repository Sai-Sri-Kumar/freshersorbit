"use client";

export default function CareerGuidesError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center bg-ivory px-4 py-12 text-center">
      <h1 className="font-serif text-2xl font-medium text-forest">Career guides could not be loaded</h1>
      <p className="mt-3 max-w-lg text-sm leading-6 text-charcoal-muted">Please try again. If the problem continues, come back a little later.</p>
      <button type="button" onClick={reset} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
        Try again
      </button>
    </main>
  );
}
