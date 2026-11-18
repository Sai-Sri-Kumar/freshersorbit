import { createAppServerClient } from '@/lib/supabase/server';
import { Job } from '@/lib/types/job';

/**
 * Fetch all jobs for Expiry Management.
 * Includes all standard job listing and metadata fields.
 */
export async function getExpiryManagementJobs(): Promise<Job[]> {
  const supabase = await createAppServerClient();
  const { data, error } = await supabase
    .from('jobs')
    .select(`
      id, title, slug, company_name, role_description, key_responsibilities,
      location, employment_type, eligibility, skills,
      salary_min, salary_max, salary_currency, salary_disclosed,
      deadline, source_url, application_url,
      publication_status, verification_status,
      verified_at, published_at, date_posted, expires_at,
      created_at, updated_at
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch jobs for Expiry Management:', error);
    throw error;
  }
  return (data || []) as Job[];
}

