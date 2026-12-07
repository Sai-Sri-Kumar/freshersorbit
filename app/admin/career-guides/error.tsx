"use client";

export default function CareerGuidesError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ivory p-4">
      <section role="alert" className="w-full max-w-lg rounded-xl border border-terracotta/30 bg-white p-6 text-center shadow-card">
        <h1 className="font-serif text-2xl font-medium text-forest">Career Guides could not be loaded</h1>
        <p className="mt-2 text-sm leading-6 text-charcoal-muted">{error.message || "A data access error occurred."}</p>
        <button type="button" onClick={reset} className="mt-5 rounded-md bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark">Try again</button>
      </section>
    </div>
  );
}
