import Link from "next/link";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminCareerGuidesList } from "@/components/admin-career-guides-list";
import { fetchAllCareerGuidesForAdmin } from "@/lib/supabase/career-guides";
import { fetchRoleFamiliesForAdmin } from "@/lib/supabase/role-families";
import type { RoleFamily } from "@/lib/role-families";

export const dynamic = "force-dynamic";

type AdminCareerGuidesPageProps = {
  searchParams: Promise<{ saved?: string | string[] }>;
};

export default async function AdminCareerGuidesPage({ searchParams }: AdminCareerGuidesPageProps) {
  const { saved } = await searchParams;
  const [guides, roleFamilyResult] = await Promise.all([
    fetchAllCareerGuidesForAdmin(),
    fetchRoleFamiliesForAdmin().then((families) => ({ families, error: null as string | null }))
      .catch((error: unknown) => ({
        families: [] as RoleFamily[],
        error: error instanceof Error ? error.message : "Unable to load Role Family names.",
      })),
  ]);

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      <AdminSidebar />
      <div className="min-h-screen lg:pl-64">
        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <header className="flex flex-col justify-between gap-4 border-b border-sand pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">Editorial workspace</p>
              <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-forest sm:text-4xl">Career Guides</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-charcoal-muted">Create and maintain structured role preparation guides.</p>
            </div>
            <Link href="/admin/career-guides/create" className="inline-flex items-center justify-center gap-2 rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-paper transition-colors hover:bg-forest-dark">
              <span aria-hidden="true">+</span> Create Guide
            </Link>
          </header>

          <AdminCareerGuidesList
            initialGuides={guides}
            roleFamilies={roleFamilyResult.families}
            roleFamiliesError={roleFamilyResult.error}
            savedSuccess={saved === "1"}
          />
        </main>
      </div>
    </div>
  );
}
