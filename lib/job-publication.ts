export const DEFAULT_JOB_EXPIRY_DAYS = 30;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export type PublicationLifecycleState = {
  publication_status: string | null;
  verification_status: string | null;
  published_at: string | null;
  deadline?: string | null;
};

export type PublicationLifecycleTarget = {
  publication_status: string;
  verification_status: string;
  deadline: string | null;
  expires_at: string | null;
};

export type PublicationLifecycleUpdate = {
  published_at?: string;
  expires_at?: string;
};

export type PublicationLifecycleOptions = {
  /** Keep a legacy, unknown publication time unknown during re-verification. */
  preserveUnknownPublishedAt?: boolean;
};

export function requiresExplicitExpiry(
  target: PublicationLifecycleTarget,
  publishedAt: string | null,
): boolean {
  return target.publication_status === "published"
    && target.verification_status === "verified"
    && !target.deadline
    && !target.expires_at
    && !publishedAt;
}

export function isLegacyReverificationWithoutPublicationDate(
  current: PublicationLifecycleState,
): boolean {
  return current.publication_status === "published"
    && current.verification_status === "needs_recheck"
    && !current.published_at;
}

/**
 * Calculate fields when a job first becomes publicly eligible. Preserve the
 * first observed publication timestamp across edits and later publication
 * cycles; never use record creation, verification, or employer posting time.
 */
export function getPublicationLifecycleUpdate(
  current: PublicationLifecycleState,
  target: PublicationLifecycleTarget,
  now = new Date(),
  options: PublicationLifecycleOptions = {},
): PublicationLifecycleUpdate {
  if (target.publication_status !== "published" || target.verification_status !== "verified") {
    return {};
  }

  const wasPublic = current.publication_status === "published"
    && current.verification_status === "verified";
  let publishedAt = current.published_at;
  const update: PublicationLifecycleUpdate = {};

  if (!wasPublic && !publishedAt && !options.preserveUnknownPublishedAt) {
    publishedAt = now.toISOString();
    update.published_at = publishedAt;
  }

  const deadlineRemoved = Boolean(current.deadline && !target.deadline);
  if ((!wasPublic || deadlineRemoved) && !target.deadline && !target.expires_at && publishedAt) {
    update.expires_at = new Date(
      new Date(publishedAt).getTime() + DEFAULT_JOB_EXPIRY_DAYS * DAY_IN_MILLISECONDS,
    ).toISOString();
  }

  return update;
}
