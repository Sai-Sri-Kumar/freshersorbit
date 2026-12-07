import { AdminSidebar } from "@/components/admin-sidebar";

export default function RoleFamiliesLoading() {
  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal" aria-busy="true" aria-label="Loading role families">
      <AdminSidebar />
      <div className="min-h-screen lg:pl-64">
        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="h-24 animate-pulse rounded-xl border border-sand bg-white" />
          <div className="h-20 animate-pulse rounded-xl border border-sand bg-white" />
          <div className="h-80 animate-pulse rounded-xl border border-sand bg-white" />
        </main>
      </div>
    </div>
  );
}
