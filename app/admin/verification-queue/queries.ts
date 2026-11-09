import { createAppServerClient } from '@/lib/supabase/server';
import { Job } from '@/lib/types/job';

/**
 * Fetch all jobs needed for the Verification Queue.
 * Includes the structured role details available to the drawer.
 */
export async function getVerificationJobs(): Promise<Job[]> {
  const supabase = await createAppServerClient();
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      id, title, slug, company_name, role_description, key_responsibilities,
      location, employment_type, eligibility, skills,
      salary_min, salary_max, salary_currency, salary_disclosed,
      deadline, source_url, application_url,
      publication_status, verification_status,
      verified_at, expires_at,
      created_at, updated_at
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch verification jobs:', error);
    throw error;
  }
  return data as Job[];
}

