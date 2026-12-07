export default function CareerGuidesLoading() {
  return (
    <main aria-label="Loading career guides" aria-busy="true" className="mx-auto min-h-[60vh] w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-9 w-64 animate-pulse rounded bg-sand" />
      <div className="mt-4 h-5 max-w-xl animate-pulse rounded bg-sand/70" />
      <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <li key={index} className="h-56 animate-pulse rounded-xl border border-sand bg-white" />)}
      </ul>
    </main>
  );
}
