/**
 * Calendar‑date utilities for the Verification Queue and Expiry Management.
 * All functions operate in the Asia/Kolkata time zone and use plain
 * YYYY‑MM‑DD strings or ISO strings formatted with Intl for Asia/Kolkata.
 */

// Asia/Kolkata time‑zone identifier used by Intl APIs
export const KOLKATA_TZ = 'Asia/Kolkata';

// Exactly 7 days in milliseconds (7 * 24 * 60 * 60 * 1000)
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** Validate a date-only value without accepting rollover dates such as February 30. */
export function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.toISOString().slice(0, 10) === value;
}

function daysFromTodayKolkata(dateValue: string, now = new Date()): number | null {
  if (!isValidCalendarDate(dateValue)) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = todayKolkata(now).split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

/**
 * Returns today’s calendar date in Asia/Kolkata as "YYYY‑MM‑DD".
 */
export function todayKolkata(now = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: KOLKATA_TZ });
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
export function isDeadlineApproaching(deadline: string | null, now = new Date()): boolean {
  if (!deadline) return false;
  const today = todayKolkata(now);
  const [year, month, day] = today.split('-').map(Number);
  const maxDay = new Date(Date.UTC(year, month - 1, day + 2)).toISOString().slice(0, 10);
  return deadline >= today && deadline <= maxDay;
}

/**
 * Deadline Passed – any date earlier than today in Asia/Kolkata.
 */
export function isDeadlinePassed(deadline: string | null, now = new Date()): boolean {
  if (!deadline) return false;
  return deadline < todayKolkata(now);
}

/**
 * Returns true if the expiry timestamp is equal to or earlier than the current timestamp.
 * A NULL expires_at means no expiry restriction.
 */
export function isExpiryPassed(expires_at: string | null, now = new Date()): boolean {
  if (!expires_at) return false;
  return new Date(expires_at).getTime() <= now.getTime();
}

export type EffectiveExpiryCutoff = {
  source: 'deadline' | 'expires_at';
  timestamp: number;
};

/**
 * Resolve the earliest applicable cutoff. DATE deadlines remain valid through
 * the end of their Asia/Kolkata calendar day; expires_at is an exact instant.
 */
export function getEffectiveExpiryCutoff(
  deadline: string | null | undefined,
  expires_at: string | null | undefined,
): EffectiveExpiryCutoff | null {
  const candidates: EffectiveExpiryCutoff[] = [];
  if (deadline && isValidCalendarDate(deadline)) {
    const deadlineCutoff = new Date(`${deadline}T00:00:00.000+05:30`).getTime() + 24 * 60 * 60 * 1000;
    if (Number.isFinite(deadlineCutoff)) candidates.push({ source: 'deadline', timestamp: deadlineCutoff });
  }
  if (expires_at) {
    const expiryCutoff = new Date(expires_at).getTime();
    if (Number.isFinite(expiryCutoff)) candidates.push({ source: 'expires_at', timestamp: expiryCutoff });
  }
  if (candidates.length === 0) return null;
  return candidates.reduce((earliest, candidate) =>
    candidate.timestamp < earliest.timestamp ? candidate : earliest,
  );
}

export type EffectiveExpirySortableJob = {
  id: string;
  created_at: string;
  deadline: string | null;
  expires_at: string | null;
};

export function compareJobsByEffectiveExpiry(
  first: EffectiveExpirySortableJob,
  second: EffectiveExpirySortableJob,
  direction: 'earliest' | 'latest',
): number {
  const firstExpiry = getEffectiveExpiryCutoff(first.deadline, first.expires_at)?.timestamp ?? null;
  const secondExpiry = getEffectiveExpiryCutoff(second.deadline, second.expires_at)?.timestamp ?? null;

  if (firstExpiry !== secondExpiry) {
    if (firstExpiry === null) return 1;
    if (secondExpiry === null) return -1;
    return direction === 'earliest' ? firstExpiry - secondExpiry : secondExpiry - firstExpiry;
  }

  const recentFirst = new Date(second.created_at).getTime() - new Date(first.created_at).getTime();
  return Number.isFinite(recentFirst) && recentFirst !== 0
    ? recentFirst
    : first.id.localeCompare(second.id);
}

/**
 * Returns true if the job is considered expired.
 * A job is expired when its deadline has passed (calendar‑based) OR
 * its expires_at timestamp exists and is earlier than or equal to now.
 */
export function isJobExpired(job: {
  deadline: string | null;
  expires_at: string | null;
}, now = new Date()): boolean {
  const cutoff = getEffectiveExpiryCutoff(job.deadline, job.expires_at);
  return cutoff !== null && cutoff.timestamp <= now.getTime();
}

/**
 * Expiring Soon for Expiry Management:
 * Published and verified listings with an employer deadline or listing expiry
 * within the next 7 days.
 */
export function isExpiringSoon(job: {
  publication_status: string;
  verification_status: string;
  deadline?: string | null;
  expires_at: string | null;
}, now = new Date()): boolean {
  if (
    job.publication_status !== 'published' ||
    job.verification_status !== 'verified'
  ) {
    return false;
  }
  const cutoff = getEffectiveExpiryCutoff(job.deadline, job.expires_at);
  if (!cutoff) return false;
  const nowMs = now.getTime();
  if (cutoff.timestamp <= nowMs) return false;
  if (cutoff.source === 'deadline' && job.deadline) {
    const deadlineDays = daysFromTodayKolkata(job.deadline, now);
    return deadlineDays !== null && deadlineDays <= 7;
  }
  return cutoff.timestamp <= nowMs + SEVEN_DAYS_MS;
}

/**
 * Expired listing for Expiry Management:
 * Listings whose employer deadline has passed or whose listing expiry timestamp
 * has passed. Excludes closed listings from active expired-listing categories.
 */
export function isExpiredListing(job: {
  publication_status?: string;
  deadline?: string | null;
  expires_at: string | null;
}, now = new Date()): boolean {
  if (job.publication_status === 'closed') return false;
  const cutoff = getEffectiveExpiryCutoff(job.deadline ?? null, job.expires_at);
  return cutoff !== null && cutoff.timestamp <= now.getTime();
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
}, now = new Date()): boolean {
  return (
    job.publication_status === 'published' &&
    job.verification_status === 'verified' &&
    !isJobExpired(job, now)
  );
}

/**
 * No Expiry Set for Expiry Management:
 * Published and verified listings with neither an employer deadline nor listing expiry.
 */
export function isNoExpirySet(job: {
  publication_status: string;
  verification_status: string;
  deadline?: string | null;
  expires_at: string | null;
}): boolean {
  return (
    job.publication_status === 'published' &&
    job.verification_status === 'verified' &&
    job.deadline == null &&
    job.expires_at === null
  );
}

/**
 * Returns human-readable remaining days info and status for a listing expiry date.
 */
export function getExpiryRemainingInfo(
  expires_at: string | null,
  job?: { publication_status: string; verification_status: string; deadline?: string | null },
  now = new Date(),
): {
  text: string;
  state: 'active' | 'expiring_soon' | 'expired' | 'no_expiry';
  days: number | null;
} {
  const cutoff = getEffectiveExpiryCutoff(job?.deadline, expires_at);
  if (!cutoff) {
    return {
      text: 'No expiry set',
      state: 'no_expiry',
      days: null,
    };
  }

  const nowMs = now.getTime();
  const isPublishedAndVerified = !job || (
    job.publication_status === 'published' && job.verification_status === 'verified'
  );

  if (cutoff.source === 'deadline' && job?.deadline) {
    const deadlineDays = daysFromTodayKolkata(job.deadline, now);
    const expired = cutoff.timestamp <= now.getTime();
    const isSoon = deadlineDays !== null && deadlineDays <= 7;
    return {
      text: expired
        ? 'Application deadline passed'
        : deadlineDays === 0
          ? 'Application deadline today'
          : `Application deadline in ${deadlineDays ?? 0} ${deadlineDays === 1 ? 'day' : 'days'}`,
      state: expired ? 'expired' : isSoon && isPublishedAndVerified ? 'expiring_soon' : 'active',
      days: deadlineDays,
    };
  }

  if (cutoff.timestamp <= nowMs) {
    const diffMs = nowMs - cutoff.timestamp;
    const daysAgo = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    return {
      text: daysAgo === 0 ? 'Expired today' : `Expired ${daysAgo}d ago`,
      state: 'expired',
      days: -daysAgo,
    };
  }

  const diffMs = cutoff.timestamp - nowMs;
  const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const hoursRemaining = Math.floor(diffMs / (60 * 60 * 1000));

  const isSoon = diffMs <= SEVEN_DAYS_MS;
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
}, now = new Date()): boolean {
  return (
    job.verification_status === 'verified' &&
    !isJobExpired(job, now)
  );
}
