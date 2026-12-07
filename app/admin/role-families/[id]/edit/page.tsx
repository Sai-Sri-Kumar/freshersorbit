import { notFound } from "next/navigation";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminRoleFamilyForm } from "@/components/admin-role-family-form";
import { fetchRoleFamilyByIdForAdmin } from "@/lib/supabase/role-families";

export const dynamic = "force-dynamic";

export default async function EditRoleFamilyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const family = await fetchRoleFamilyByIdForAdmin(id);
  if (!family) notFound();

  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      <AdminSidebar />
      <div className="min-h-screen lg:pl-64">
        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <AdminRoleFamilyForm mode="edit" initialFamily={family} />
        </main>
      </div>
    </div>
  );
}
