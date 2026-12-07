import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminRoleFamilyForm } from "@/components/admin-role-family-form";

export const dynamic = "force-dynamic";

export default function CreateRoleFamilyPage() {
  return (
    <div className="min-h-screen bg-ivory font-sans text-charcoal">
      <AdminSidebar />
      <div className="min-h-screen lg:pl-64">
        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <AdminRoleFamilyForm mode="create" />
        </main>
      </div>
    </div>
  );
}
