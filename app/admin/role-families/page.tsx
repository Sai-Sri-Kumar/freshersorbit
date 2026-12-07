import Link from "next/link";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminRoleFamiliesList } from "@/components/admin-role-families-list";
import { fetchRoleFamilyManagementDataForAdmin } from "@/lib/supabase/role-families";

export const dynamic = "force-dynamic";

export default async function AdminRoleFamiliesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  const [{ saved }, result] = await Promise.all([
    searchParams,
    fetchRoleFamilyManagementDataForAdmin().then((data) => ({ data, error: null as string | null }))
      .catch((error: unknown) => ({ data: null, error: error instanceof Error ? error.message : "Unable to load role families." })),
  ]);

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      <AdminSidebar />
      <div className="min-h-screen lg:pl-64">
        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <header className="flex flex-col justify-between gap-4 border-b border-sand pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">Editorial workspace</p>
              <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-forest sm:text-4xl">Role Families</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-charcoal-muted">Manage the shared role classifications used across the FreshersOrbit registry.</p>
            </div>
            <Link href="/admin/role-families/create" className="inline-flex items-center justify-center gap-2 rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-paper transition-colors hover:bg-forest-dark">
              <span aria-hidden="true">+</span> Create Role Family
            </Link>
          </header>

          {result.error ? (
            <div role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta-soft p-5 text-sm text-terracotta-dark">
              <h2 className="font-semibold">Unable to load role family management data</h2>
              <p className="mt-1">{result.error}</p>
            </div>
          ) : (
            <AdminRoleFamiliesList
              families={result.data!.families}
              usageError={result.data!.usageError}
              savedSuccess={saved === "1"}
            />
          )}
        </main>
      </div>
    </div>
  );
}
