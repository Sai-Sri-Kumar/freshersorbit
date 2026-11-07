/**
 * Calendar‑date utilities for the Verification Queue and Expiry Management.
 * All functions operate in the Asia/Kolkata time zone and use plain
 * YYYY‑MM‑DD strings or ISO strings formatted with Intl for Asia/Kolkata.
 */

// Asia/Kolkata time‑zone identifier used by Intl APIs
export const KOLKATA_TZ = 'Asia/Kolkata';

// Exactly 7 days in milliseconds (7 * 24 * 60 * 60 * 1000)
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Returns today’s calendar date in Asia/Kolkata as "YYYY‑MM‑DD".
 */
export function todayKolkata(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: KOLKATA_TZ });
}

/**
 * Returns the date string N calendar days after today (Asia/Kolkata).
 * Uses UTC components to avoid time‑zone drift.
 */
export function addDaysToKolkata(days: number): string {
  const today = todayKolkata(); // e.g. "2024-09-30"
  const [y, m, d] = today.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d + days));
  // Slice to keep only the date part (YYYY‑MM‑DD)
  return utcDate.toISOString().slice(0, 10);
}

/**
 * Formats a YYYY-MM-DD date string into "DD MMM YYYY" in Asia/Kolkata.
 */
export function formatKolkataDate(dateStr: string | null): string {
  if (!dateStr) return 'Not set';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) {
      const dObj = new Date(dateStr);
      if (isNaN(dObj.getTime())) return dateStr;
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: KOLKATA_TZ,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(dObj);
    }
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(utcDate);
  } catch {
    return dateStr;
  }
}

/**
 * Formats an ISO timestamp into "DD MMM YYYY, hh:mm a IST" in Asia/Kolkata.
 */
export function formatKolkataDateTime(isoStr: string | null): string {
  if (!isoStr) return 'Not set';
  try {
    const dObj = new Date(isoStr);
    if (isNaN(dObj.getTime())) return isoStr;
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TZ,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dObj);
    return `${formatted} IST`;
  } catch {
    return isoStr;
  }
}

/**
 * Deadline Approaching – today or the next two calendar days in Asia/Kolkata.
 */
export function isDeadlineApproaching(deadline: string | null): boolean {
  if (!deadline) return false;
  const today = todayKolkata();
  const maxDay = addDaysToKolkata(2);
  return deadline >= today && deadline <= maxDay;
}

/**
 * Deadline Passed – any date earlier than today in Asia/Kolkata.
 */
export function isDeadlinePassed(deadline: string | null): boolean {
  if (!deadline) return false;
  return deadline < todayKolkata();
}

/**
 * Returns true if the expiry timestamp is equal to or earlier than the current timestamp.
 * A NULL expires_at means no expiry restriction.
 */
export function isExpiryPassed(expires_at: string | null): boolean {
  if (!expires_at) return false;
  return new Date(expires_at).getTime() <= Date.now();
}

/**
 * Returns true if the job is considered expired.
 * A job is expired when its deadline has passed (calendar‑based) OR
 * its expires_at timestamp exists and is earlier than or equal to now.
 */
export function isJobExpired(job: {
  deadline: string | null;
  expires_at: string | null;
}): boolean {
  const deadlineExpired = isDeadlinePassed(job.deadline);
  const expiresExpired = isExpiryPassed(job.expires_at);
  return deadlineExpired || expiresExpired;
}

/**
 * Expiring Soon for Expiry Management:
 * Published and verified listings whose non-null expires_at timestamp is
 * greater than the current timestamp and less than or equal to the current timestamp plus 7 days.
 */
export function isExpiringSoon(job: {
  publication_status: string;
  verification_status: string;
  expires_at: string | null;
}): boolean {
  if (
    job.publication_status !== 'published' ||
    job.verification_status !== 'verified' ||
    !job.expires_at
  ) {
    return false;
  }
  const expiryTime = new Date(job.expires_at).getTime();
  const now = Date.now();
  return expiryTime > now && expiryTime <= now + SEVEN_DAYS_MS;
}

/**
 * Expired listing for Expiry Management:
 * Listings whose non-null expires_at timestamp is less than or equal to the current timestamp.
 * Excludes closed listings so they do not populate active expired-listing categories.
 */
export function isExpiredListing(job: {
  publication_status?: string;
  expires_at: string | null;
}): boolean {
  if (!job.expires_at) return false;
  if (job.publication_status === 'closed') return false;
  return new Date(job.expires_at).getTime() <= Date.now();
}

/**
 * Active Job for Expiry Management:
 * Published and verified listings that have not passed their applicable
 * application deadline or listing expiry.
 */
export function isActiveJob(job: {
  publication_status: string;
  verification_status: string;
  deadline: string | null;
  expires_at: string | null;
}): boolean {
  return (
    job.publication_status === 'published' &&
    job.verification_status === 'verified' &&
    !isDeadlinePassed(job.deadline) &&
    !isExpiryPassed(job.expires_at)
  );
}

/**
 * No Expiry Set for Expiry Management:
 * Published and verified listings with expires_at IS NULL.
 */
export function isNoExpirySet(job: {
  publication_status: string;
  verification_status: string;
  expires_at: string | null;
}): boolean {
  return (
    job.publication_status === 'published' &&
    job.verification_status === 'verified' &&
    job.expires_at === null
  );
}

/**
 * Returns human-readable remaining days info and status for a listing expiry date.
 */
export function getExpiryRemainingInfo(
  expires_at: string | null,
  job?: { publication_status: string; verification_status: string }
): {
  text: string;
  state: 'active' | 'expiring_soon' | 'expired' | 'no_expiry';
  days: number | null;
} {
  if (!expires_at) {
    return {
      text: 'No expiry set',
      state: 'no_expiry',
      days: null,
    };
  }

  const now = Date.now();
  const expiryMs = new Date(expires_at).getTime();

  if (expiryMs <= now) {
    const diffMs = now - expiryMs;
    const daysAgo = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    return {
      text: daysAgo === 0 ? 'Expired today' : `Expired ${daysAgo}d ago`,
      state: 'expired',
      days: -daysAgo,
    };
  }

  const diffMs = expiryMs - now;
  const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const hoursRemaining = Math.floor(diffMs / (60 * 60 * 1000));

  const isSoon = diffMs <= SEVEN_DAYS_MS;
  const isPublishedAndVerified =
    !job ||
    (job.publication_status === 'published' &&
      job.verification_status === 'verified');

  const state = isSoon && isPublishedAndVerified ? 'expiring_soon' : 'active';

  if (hoursRemaining < 24) {
    return {
      text: hoursRemaining <= 1 ? 'Expires in < 1h' : `Expires in ${hoursRemaining}h`,
      state,
      days: 0,
    };
  }

  return {
    text: `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining`,
    state,
    days: daysRemaining,
  };
}

/**
 * Returns a human-readable reason why a job cannot be published,
 * or null if the job is eligible for publishing.
 */
export function getPublishIneligibilityReason(job: {
  verification_status: string;
  publication_status?: string;
  deadline: string | null;
  expires_at: string | null;
}): string | null {
  if (job.publication_status === 'published') {
    return 'Job is already published.';
  }
  if (job.verification_status !== 'verified') {
    return 'Job must be verified before it can be published.';
  }
  if (isDeadlinePassed(job.deadline)) {
    return 'Application deadline has passed.';
  }
  if (isExpiryPassed(job.expires_at)) {
    return 'Listing expiry date has passed.';
  }
  return null;
}

/**
 * Returns true if the job satisfies all publishing eligibility criteria:
 * 1. verification_status === 'verified'
 * 2. deadline has not passed (Asia/Kolkata date)
 * 3. expires_at has not passed (timestamp)
 */
export function isJobPublishEligible(job: {
  verification_status: string;
  deadline: string | null;
  expires_at: string | null;
}): boolean {
  return (
    job.verification_status === 'verified' &&
    !isDeadlinePassed(job.deadline) &&
    !isExpiryPassed(job.expires_at)
  );
}
