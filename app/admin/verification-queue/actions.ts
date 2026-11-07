// app/admin/verification-queue/actions.ts

/**
 * Server Actions for the Verification Queue.
 */

'use server';

import { createAppServerClient } from '@/lib/supabase/server';
import { Job } from '@/lib/types/job';
import { isDeadlinePassed, isExpiryPassed } from '@/lib/helpers/date';

/** Simple UUID validation */
const isValidUuid = (id: string): boolean =>
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
    id,
  );

/** Verify a job by its UUID.
 *  - Checks authentication and admin membership.
 *  - Updates verification_status to 'verified' and sets verified_at to now (ISO).
 *  - Returns the updated job record.
 */
export async function verifyJob(id: string): Promise<Job> {
  // --- Authentication ----------------------------------------------------
  const supabase = await createAppServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthenticated');
  }

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();
  if (adminError || !admin) {
    throw new Error('Unauthorized – admin required');
  }

  // --- Input validation --------------------------------------------------
  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  // --- Fetch the job (to see current status) ---------------------------
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  // If already verified, simply return the existing record (no DB write).
  if (existingJob.verification_status === 'verified') {
    return existingJob as Job;
  }

  // --- Perform the update -----------------------------------------------
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      verification_status: 'verified',
      verified_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    throw new Error('Failed to verify job');
  }

  // Return the updated record typed as Job.
  return updatedJob as Job;
}

/** Mark a job for recheck by its UUID.
 *  - Checks authentication and admin membership.
 *  - Updates verification_status to 'needs_recheck' and sets verified_at to NULL.
 *  - Returns the updated job record.
 */
export async function markForRecheck(id: string): Promise<Job> {
  // --- Authentication ----------------------------------------------------
  const supabase = await createAppServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthenticated');
  }

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();
  if (adminError || !admin) {
    throw new Error('Unauthorized – admin required');
  }

  // --- Input validation --------------------------------------------------
  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  // --- Fetch the job (to see current status) ---------------------------
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  // If already marked for recheck, simply return the existing record (no DB write).
  if (existingJob.verification_status === 'needs_recheck') {
    return existingJob as Job;
  }

  // --- Perform the update -----------------------------------------------
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      verification_status: 'needs_recheck',
      verified_at: null,
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    throw new Error('Failed to mark job for recheck');
  }

  // Return the updated record typed as Job.
  return updatedJob as Job;
}

export const markJobForRecheck = markForRecheck;

/** Reject a job by its UUID.
 *  - Checks authentication and admin membership.
 *  - Updates verification_status to 'rejected' and sets verified_at to NULL.
 *  - Returns the updated job record.
 */
export async function rejectJob(id: string): Promise<Job> {
  // --- Authentication ----------------------------------------------------
  const supabase = await createAppServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthenticated');
  }

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();
  if (adminError || !admin) {
    throw new Error('Unauthorized – admin required');
  }

  // --- Input validation --------------------------------------------------
  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  // --- Fetch the job (to see current status) ---------------------------
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  // If already rejected, simply return the existing record (no DB write).
  if (existingJob.verification_status === 'rejected') {
    return existingJob as Job;
  }

  // --- Perform the update -----------------------------------------------
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      verification_status: 'rejected',
      verified_at: null,
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    throw new Error('Failed to reject job');
  }

  // Return the updated record typed as Job.
  return updatedJob as Job;
}

/** Publish a job by its UUID.
 *  - Checks authentication and admin membership.
 *  - Validates publishing eligibility:
 *    1. verification_status === 'verified'
 *    2. deadline has not passed (Asia/Kolkata date)
 *    3. expires_at has not passed (timestamp)
 *  - If already published, returns the existing record.
 *  - Updates only publication_status to 'published'.
 *  - Returns the updated job record.
 */
export async function publishJob(id: string): Promise<Job> {
  // --- Authentication ----------------------------------------------------
  const supabase = await createAppServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthenticated');
  }

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();
  if (adminError || !admin) {
    throw new Error('Unauthorized – admin required');
  }

  // --- Input validation --------------------------------------------------
  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  // --- Fetch the job (to verify current status and dates) ----------------
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  // If already published, simply return the existing record (no DB write).
  if (existingJob.publication_status === 'published') {
    return existingJob as Job;
  }

  // --- Validate publishing eligibility ----------------------------------
  if (existingJob.verification_status !== 'verified') {
    throw new Error('Cannot publish job: Job must be verified before publishing.');
  }

  if (isDeadlinePassed(existingJob.deadline)) {
    throw new Error('Cannot publish job: Application deadline has passed.');
  }

  if (isExpiryPassed(existingJob.expires_at)) {
    throw new Error('Cannot publish job: Listing expiry date has passed.');
  }

  // --- Perform the update (only publication_status) ---------------------
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      publication_status: 'published',
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    throw new Error('Failed to publish job');
  }

  // Return the updated record typed as Job.
  return updatedJob as Job;
}
