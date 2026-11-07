// app/admin/expiry-management/actions.ts

/**
 * Server Actions for Expiry Management.
 * Provides authenticated, role-verified actions for setting and extending job listing expiry dates.
 */

'use server';

import { createAppServerClient } from '@/lib/supabase/server';
import { Job } from '@/lib/types/job';

/** Simple UUID validation */
const isValidUuid = (id: string): boolean =>
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
    id,
  );

/**
 * Helper to authenticate user and verify administrator privileges.
 */
async function authenticateAdmin() {
  const supabase = await createAppServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

  return supabase;
}

/**
 * Set Expiry action
 *
 * Accepts:
 * - id: Job UUID
 * - newExpiry: New ISO timestamp or parseable datetime string
 *
 * Rules:
 * - Allows setting expiry when expires_at is NULL.
 * - Allows changing an existing expiry timestamp.
 * - Requires new timestamp to be strictly in the future.
 * - Updates ONLY expires_at field.
 * - Returns updated Job record.
 */
export async function setJobExpiry(
  id: string,
  newExpiry: string,
): Promise<Job> {
  const supabase = await authenticateAdmin();

  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  if (!newExpiry) {
    throw new Error('Expiry date and time is required');
  }

  const targetDate = new Date(newExpiry);
  if (isNaN(targetDate.getTime())) {
    throw new Error('Invalid expiry timestamp provided');
  }

  const now = Date.now();
  if (targetDate.getTime() <= now) {
    throw new Error('New expiry date must be strictly in the future');
  }

  // Verify job exists
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('id, title, company_name, expires_at')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  // Update only expires_at
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      expires_at: targetDate.toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    console.error('Failed to set job expiry:', updateError);
    throw new Error('Failed to set job expiry in database');
  }

  return updatedJob as Job;
}

/**
 * Extend Expiry action
 *
 * Accepts:
 * - id: Job UUID
 * - newExpiry: New ISO timestamp or parseable datetime string
 *
 * Rules:
 * - Requires existing job to have a non-null expires_at.
 * - If expires_at is NULL, rejects with instructions to use Set Expiry.
 * - Requires new timestamp to be strictly in the future.
 * - Requires new timestamp to be strictly later than existing expires_at.
 * - Updates ONLY expires_at field.
 * - Returns updated Job record.
 */
export async function extendJobExpiry(
  id: string,
  newExpiry: string,
): Promise<Job> {
  const supabase = await authenticateAdmin();

  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  if (!newExpiry) {
    throw new Error('Extended expiry date and time is required');
  }

  const targetDate = new Date(newExpiry);
  if (isNaN(targetDate.getTime())) {
    throw new Error('Invalid expiry timestamp provided');
  }

  const now = Date.now();
  if (targetDate.getTime() <= now) {
    throw new Error('New expiry date must be strictly in the future');
  }

  // Verify job exists and check current expiry
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('id, title, company_name, expires_at')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  if (!existingJob.expires_at) {
    throw new Error(
      "Job does not have an existing expiry date. Please use 'Set Expiry' instead.",
    );
  }

  const currentExpiryTime = new Date(existingJob.expires_at).getTime();
  if (targetDate.getTime() <= currentExpiryTime) {
    throw new Error(
      'New expiry date must be strictly later than the current expiry date',
    );
  }

  // Update only expires_at
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      expires_at: targetDate.toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    console.error('Failed to extend job expiry:', updateError);
    throw new Error('Failed to extend job expiry in database');
  }

  return updatedJob as Job;
}

/**
 * Close Job action
 *
 * Accepts:
 * - id: Job UUID
 *
 * Rules:
 * - Authenticates user and verifies admin membership.
 * - Validates job UUID on server.
 * - Fetches existing job. If not found, throws error.
 * - If already closed (publication_status === 'closed'), returns the existing record immediately.
 * - Updates ONLY publication_status to 'closed'.
 * - Preserves verification_status, verified_at, expires_at, deadline, description, and other fields.
 * - Returns updated Job record.
 */
export async function closeJob(id: string): Promise<Job> {
  const supabase = await authenticateAdmin();

  if (!id || !isValidUuid(id)) {
    throw new Error('Invalid job ID');
  }

  // Fetch the existing job
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    throw new Error('Job not found');
  }

  // If already closed, return existing record without writing to DB
  if (existingJob.publication_status === 'closed') {
    return existingJob as Job;
  }

  // Update ONLY publication_status = 'closed'
  const { data: updatedJob, error: updateError } = await supabase
    .from('jobs')
    .update({
      publication_status: 'closed',
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedJob) {
    console.error('Failed to close job:', updateError);
    throw new Error('Failed to close job in database');
  }

  return updatedJob as Job;
}


