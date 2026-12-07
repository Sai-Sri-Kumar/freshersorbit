/**
 * app/admin/jobs/[id]/edit/page.tsx
 *
 * FreshersOrbit Admin — Edit Job Page
 * Loads existing record by ID and passes to AdminJobForm for editing.
 */

import { notFound, redirect } from "next/navigation";
import { createAppServerClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminJobForm } from "@/components/admin-job-form";
import { JobRecord } from "@/lib/job-schema";
import { fetchRoleFamiliesForAdmin } from "@/lib/supabase/role-families";
import type { RoleFamily } from "@/lib/role-families";

export const dynamic = "force-dynamic";

interface EditJobPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditJobPage({ params }: EditJobPageProps) {
  const { id } = await params;

  if (!id) {
    notFound();
  }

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

  // Fetch the job record by id
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", id)
    .single();

  if (jobError || !job) {
    notFound();
  }

  let roleFamilies: RoleFamily[] = [];
  let roleFamiliesError: string | null = null;
  try {
    // Include inactive entries as metadata so the form can preserve and label
    // this job's existing inactive assignment while offering active choices.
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
          <AdminJobForm
            mode="edit"
            initialJob={job as JobRecord}
            roleFamilies={roleFamilies}
            roleFamiliesError={roleFamiliesError}
          />
        </main>
      </div>
    </div>
  );
}

