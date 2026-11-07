// Server Component – fetches jobs and renders client UI
import VerificationQueueClient from "./components/VerificationQueueClient";
import { getVerificationJobs } from "./queries";
import { createAppServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function VerificationQueuePage() {
  // Ensure user is authenticated and is an admin
  const supabase = await createAppServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/admin/login");
  }
  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .single();
  if (error || !admin) {
    redirect("/admin/login");
  }

  const jobs = await getVerificationJobs();
  return <VerificationQueueClient initialJobs={jobs} />;
}
