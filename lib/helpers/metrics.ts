import { Job } from '@/lib/types/job';
import { isDeadlineApproaching, isJobExpired } from '@/lib/helpers/date';

/**
 * Number of unique jobs requiring attention (verification, deadline review, or expiry).
 * Excludes jobs with verification_status === 'rejected'.
 */
export function jobsNeedingAttention(jobs: Job[]): number {
  const ids = new Set<string>();
  for (const j of jobs) {
    if (j.verification_status === 'rejected') continue;
    const needsVerification = j.verification_status !== 'verified';
    const needsDeadline = isDeadlineApproaching(j.deadline);
    const needsExpiry = isJobExpired(j);
    if (needsVerification || needsDeadline || needsExpiry) {
      ids.add(j.id);
    }
  }
  return ids.size;
}

export const countNeedsVerification = (jobs: Job[]) =>
  jobs.filter(j => j.verification_status === 'unverified').length;

export const countDeadlineApproaching = (jobs: Job[]) =>
  jobs.filter(j => isDeadlineApproaching(j.deadline)).length;

export const countExpiredJobs = (jobs: Job[]) =>
  jobs.filter(j => isJobExpired(j)).length;

