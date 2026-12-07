/**
 * app/admin/jobs/create/page.tsx
 *
 * FreshersOrbit Admin — Create Job Page
 * Supports manual entry form and 1-click JSON import with live schema validation.
 */

import { redirect } from "next/navigation";
import { createAppServerClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminJobForm } from "@/components/admin-job-form";
import { fetchRoleFamiliesForAdmin } from "@/lib/supabase/role-families";
import type { RoleFamily } from "@/lib/role-families";

export const dynamic = "force-dynamic";

export default async function AdminCreateJobPage() {
  const supabase = await createAppServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: adminRecord, error: adminError } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .single();

  if (adminError || !adminRecord) {
    redirect("/admin/login?error=unauthorized");
  }

  let roleFamilies: RoleFamily[] = [];
  let roleFamiliesError: string | null = null;
  try {
    roleFamilies = await fetchRoleFamiliesForAdmin();
  } catch (error) {
    roleFamiliesError = error instanceof Error ? error.message : "Unable to load Role Families.";
  }

  // Count unverified jobs for sidebar badge
  const { count: unverifiedCount } = await supabase
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("verification_status", "unverified");

  return (
    <div className="min-h-screen bg-ivory">
      {/* Sidebar Navigation */}
      <AdminSidebar
        userEmail={user.email || "admin@freshersorbit.com"}
        unverifiedCount={unverifiedCount ?? 0}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <AdminJobForm mode="create" roleFamilies={roleFamilies} roleFamiliesError={roleFamiliesError} />
        </main>
      </div>
    </div>
  );
}

