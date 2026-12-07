import { notFound } from "next/navigation";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminCareerGuideForm } from "@/components/admin-career-guide-form";
import { fetchCareerGuideByIdForAdmin } from "@/lib/supabase/career-guides";
import { fetchRoleFamiliesForAdmin } from "@/lib/supabase/role-families";
import type { RoleFamily } from "@/lib/role-families";

export const dynamic = "force-dynamic";

export default async function EditCareerGuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const guide = await fetchCareerGuideByIdForAdmin(id);
  if (!guide) notFound();
  let roleFamilies: RoleFamily[] = [];
  let roleFamiliesError: string | null = null;
  try {
    roleFamilies = await fetchRoleFamiliesForAdmin();
  } catch (error) {
    roleFamiliesError = error instanceof Error ? error.message : "Unable to load Role Families.";
  }

  return (
    <div className="min-h-screen bg-ivory">
      <AdminSidebar />
      <div className="min-h-screen lg:pl-64">
        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <AdminCareerGuideForm
            mode="edit"
            initialGuide={guide}
            roleFamilies={roleFamilies}
            roleFamiliesError={roleFamiliesError}
          />
        </main>
      </div>
    </div>
  );
}
