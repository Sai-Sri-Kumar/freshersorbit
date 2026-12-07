export default function CareerGuidesLoading() {
  return (
    <div className="min-h-screen bg-ivory p-4 sm:p-8" aria-busy="true" aria-label="Loading Career Guides">
      <div className="mx-auto max-w-7xl animate-pulse space-y-5">
        <div className="h-10 w-64 rounded bg-sand" />
        <div className="h-32 rounded-xl border border-sand bg-white" />
        <div className="h-32 rounded-xl border border-sand bg-white" />
      </div>
    </div>
  );
}
