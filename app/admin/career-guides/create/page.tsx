import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminCareerGuideForm } from "@/components/admin-career-guide-form";
import { fetchRoleFamiliesForAdmin } from "@/lib/supabase/role-families";
import type { RoleFamily } from "@/lib/role-families";

export const dynamic = "force-dynamic";

export default async function CreateCareerGuidePage() {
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
            mode="create"
            roleFamilies={roleFamilies}
            roleFamiliesError={roleFamiliesError}
          />
        </main>
      </div>
    </div>
  );
}
