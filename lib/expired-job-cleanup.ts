import { getEffectiveExpiryCutoff } from "@/lib/helpers/date";

export const EXPIRED_JOB_CLEANUP_BATCH_SIZE = 500;

export interface CleanupPolicyJob {
  publication_status: string;
  verification_status: string;
  deadline: string | null;
  expires_at: string | null;
  published_at?: string | null;
  verified_at?: string | null;
}

export interface CleanupRpcRow extends CleanupPolicyJob {
  job_id: string;
  slug: string;
  title: string;
  effective_expiry: string;
  deletion_eligible_at: string;
  evaluated_at: string;
  eligible_for_deletion: boolean;
}

export interface CleanupDryRunCandidate {
  job_id: string;
  slug: string;
  title: string;
  effective_expiry: string;
  deletion_eligible_at: string;
}

export interface CleanupDryRunReport {
  examined: number;
  eligible: number;
  deleted: 0;
  failed: 0;
  candidates: CleanupDryRunCandidate[];
}

export type CleanupDeleteStatus =
  | "deleted"
  | "not_found"
  | "not_eligible"
  | "dependency_blocked"
  | "deletion_disabled";

export interface CleanupDeleteOutcome extends CleanupDryRunCandidate {
  status: CleanupDeleteStatus | "failed";
  deletion_timestamp?: string;
  dependency_constraint?: string;
  error?: string;
}

export interface CleanupDeletionReport {
  attempted: number;
  deleted: number;
  failed: number;
  skipped: number;
  blocked: number;
  disabled: number;
  outcomes: CleanupDeleteOutcome[];
}

export interface CleanupDeletionAttemptResult {
  status: CleanupDeleteStatus;
  deletion_timestamp?: string | null;
  dependency_constraint?: string | null;
  slug?: string | null;
  effective_expiry?: string | null;
}

export interface CleanupDeletionAuditRecord {
  job_id: string;
  slug: string;
  effective_expiry: string;
  deletion_timestamp: string;
  execution_id: string;
}

const SEVEN_DAYS_MICROSECONDS = BigInt(7) * BigInt(24) * BigInt(60) * BigInt(60) * BigInt(1_000_000);

/** Parse an ISO timestamp without losing PostgreSQL's sub-millisecond precision. */
function timestampToMicroseconds(value: string): bigint | null {
  const normalized = value.trim().replace(" ", "T");
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/i.exec(normalized);
  if (!match) return null;

  const wholeSecondMilliseconds = Date.parse(`${match[1]}${match[3]}`);
  if (!Number.isFinite(wholeSecondMilliseconds) || wholeSecondMilliseconds % 1000 !== 0) return null;

  const fraction = BigInt((match[2] ?? "").padEnd(6, "0"));
  return BigInt(wholeSecondMilliseconds) * BigInt(1000) + fraction;
}

function effectiveExpiryMicroseconds(job: CleanupPolicyJob): bigint | null {
  const cutoffs: bigint[] = [];
  const deadlineCutoff = getEffectiveExpiryCutoff(job.deadline, null);
  if (deadlineCutoff) cutoffs.push(BigInt(deadlineCutoff.timestamp) * BigInt(1000));

  if (job.expires_at) {
    const expiryCutoff = timestampToMicroseconds(job.expires_at);
    if (expiryCutoff !== null) cutoffs.push(expiryCutoff);
  }

  return cutoffs.length > 0 ? cutoffs.reduce((earliest, cutoff) => cutoff < earliest ? cutoff : earliest) : null;
}

function auditAsDeleted(
  audit: CleanupDeletionAuditRecord,
  jobId: string,
  executionId: string,
): CleanupDeletionAttemptResult {
  if (audit.job_id !== jobId || audit.execution_id !== executionId) {
    throw new Error("Cleanup audit lookup returned a record for a different job or execution.");
  }
  if (
    timestampToMicroseconds(audit.effective_expiry) === null ||
    timestampToMicroseconds(audit.deletion_timestamp) === null
  ) {
    throw new Error("Cleanup audit lookup returned an invalid timestamp.");
  }

  return {
    status: "deleted",
    deletion_timestamp: audit.deletion_timestamp,
    slug: audit.slug,
    effective_expiry: audit.effective_expiry,
  };
}

/**
 * Reconcile an ambiguous deletion RPC using the transactionally written audit
 * row. If no row exists, retry once with the same execution ID; the SQL RPC is
 * idempotent for that ID. A deletion is never inferred from a missing job.
 */
export async function reconcileCleanupDeletion(
  jobId: string,
  executionId: string,
  deleteRpc: () => Promise<CleanupDeletionAttemptResult>,
  findAudit: () => Promise<CleanupDeletionAuditRecord | null>,
): Promise<CleanupDeletionAttemptResult> {
  let firstError: unknown;

  try {
    const result = await deleteRpc();
    if (result.status === "deleted") return result;
    if (result.status !== "not_found") return result;

    const audit = await findAudit();
    return audit ? auditAsDeleted(audit, jobId, executionId) : result;
  } catch (error) {
    firstError = error;
  }

  try {
    const priorAudit = await findAudit();
    if (priorAudit) return auditAsDeleted(priorAudit, jobId, executionId);
  } catch {
    // Retry once below; the database RPC itself checks the same audit row.
  }

  let retryResult: CleanupDeletionAttemptResult;
  try {
    retryResult = await deleteRpc();
  } catch (retryError) {
    try {
      const finalAudit = await findAudit();
      if (finalAudit) return auditAsDeleted(finalAudit, jobId, executionId);
    } catch {
      // Keep the outcome unknown and fail closed below.
    }
    throw new Error("Cleanup deletion outcome could not be reconciled from its audit record.", {
      cause: retryError ?? firstError,
    });
  }

  if (retryResult.status === "deleted") return retryResult;

  const finalAudit = await findAudit();
  return finalAudit ? auditAsDeleted(finalAudit, jobId, executionId) : retryResult;
}

export function isEligibleForExpiredJobCleanup(
  job: CleanupPolicyJob,
  evaluatedAt: Date | string,
): boolean {
  if (
    !["published", "expired"].includes(job.publication_status) ||
    job.verification_status !== "verified"
  ) {
    return false;
  }

  const effectiveExpiry = effectiveExpiryMicroseconds(job);
  if (evaluatedAt instanceof Date && !Number.isFinite(evaluatedAt.getTime())) return false;
  const evaluatedAtMicroseconds = timestampToMicroseconds(
    typeof evaluatedAt === "string" ? evaluatedAt : evaluatedAt.toISOString(),
  );
  if (effectiveExpiry === null || evaluatedAtMicroseconds === null) return false;

  return effectiveExpiry + SEVEN_DAYS_MICROSECONDS <= evaluatedAtMicroseconds;
}

export async function deleteEligibleExpiredJobs(
  candidates: CleanupDryRunCandidate[],
  deleteOne: (candidate: CleanupDryRunCandidate) => Promise<{
    status: CleanupDeleteStatus;
    deletion_timestamp?: string | null;
    dependency_constraint?: string | null;
    slug?: string | null;
    effective_expiry?: string | null;
  }>,
  batchSize = 10,
  onProgress?: (report: CleanupDeletionReport) => void,
): Promise<CleanupDeletionReport> {
  const outcomes: CleanupDeleteOutcome[] = [];
  const safeBatchSize = Math.max(1, Math.min(Math.floor(batchSize), 25));
  const getReport = (): CleanupDeletionReport => ({
    attempted: outcomes.length,
    deleted: outcomes.filter((outcome) => outcome.status === "deleted").length,
    failed: outcomes.filter((outcome) => outcome.status === "failed").length,
    skipped: outcomes.filter((outcome) => outcome.status === "not_found" || outcome.status === "not_eligible").length,
    blocked: outcomes.filter((outcome) => outcome.status === "dependency_blocked").length,
    disabled: outcomes.filter((outcome) => outcome.status === "deletion_disabled").length,
    outcomes: [...outcomes],
  });

  for (let offset = 0; offset < candidates.length; offset += safeBatchSize) {
    const batch = candidates.slice(offset, offset + safeBatchSize);
    const results = await Promise.allSettled(batch.map(async (candidate) => ({
      candidate,
      result: await deleteOne(candidate),
    })));

    for (let index = 0; index < results.length; index += 1) {
      const settled = results[index];
      const candidate = batch[index];
      if (settled.status === "rejected") {
        outcomes.push({ ...candidate, status: "failed", error: "Database deletion RPC failed for this record." });
        onProgress?.(getReport());
        continue;
      }

      outcomes.push({
        ...settled.value.candidate,
        status: settled.value.result.status,
        ...(settled.value.result.slug ? { slug: settled.value.result.slug } : {}),
        ...(settled.value.result.effective_expiry ? { effective_expiry: settled.value.result.effective_expiry } : {}),
        ...(settled.value.result.deletion_timestamp
          ? { deletion_timestamp: settled.value.result.deletion_timestamp }
          : {}),
        ...(settled.value.result.dependency_constraint
          ? { dependency_constraint: settled.value.result.dependency_constraint }
          : {}),
      });
      onProgress?.(getReport());
    }
  }

  return getReport();
}

/**
 * Collects read-only database candidate pages and cross-checks the SQL policy
 * result before returning any candidate for reporting. No write operation is
 * accepted or performed by this function.
 */
export async function collectExpiredJobCleanupDryRun(
  fetchPage: (cursor: string | null, evaluatedAt: string | null) => Promise<CleanupRpcRow[]>,
  onProgress?: (examined: number, candidates: CleanupDryRunCandidate[]) => void,
): Promise<CleanupDryRunReport> {
  const candidates: CleanupDryRunCandidate[] = [];
  let examined = 0;
  let cursor: string | null = null;
  let evaluatedAt: string | null = null;

  while (true) {
    const rows = await fetchPage(cursor, evaluatedAt);
    if (rows.length === 0) break;

    if (!evaluatedAt) evaluatedAt = rows[0].evaluated_at;
    const evaluatedAtMicroseconds = timestampToMicroseconds(evaluatedAt);
    if (evaluatedAtMicroseconds === null) {
      throw new Error("Cleanup RPC returned an invalid evaluation timestamp.");
    }

    examined += rows.length;
    for (const row of rows) {
      const cutoff = effectiveExpiryMicroseconds(row);
      if (cutoff === null) throw new Error("Cleanup RPC returned a record without an effective expiry.");

      const rpcExpiry = timestampToMicroseconds(row.effective_expiry);
      const rpcEligibleAt = timestampToMicroseconds(row.deletion_eligible_at);
      if (rpcExpiry === null || rpcEligibleAt === null) {
        throw new Error("Cleanup RPC returned an invalid expiry timestamp.");
      }
      const expectedEligibleAt = cutoff + SEVEN_DAYS_MICROSECONDS;
      const expectedEligible = expectedEligibleAt <= evaluatedAtMicroseconds;

      if (
        rpcExpiry !== cutoff ||
        rpcEligibleAt !== expectedEligibleAt ||
        row.evaluated_at !== evaluatedAt ||
        row.eligible_for_deletion !== expectedEligible
      ) {
        throw new Error("Cleanup RPC result did not match the verified expiry policy; run stopped safely.");
      }

      if (row.eligible_for_deletion) {
        candidates.push({
          job_id: row.job_id,
          slug: row.slug,
          title: row.title,
          effective_expiry: row.effective_expiry,
          deletion_eligible_at: row.deletion_eligible_at,
        });
      }
      cursor = row.job_id;
    }

    onProgress?.(examined, [...candidates]);

    if (rows.length < EXPIRED_JOB_CLEANUP_BATCH_SIZE) break;
  }

  return {
    examined,
    eligible: candidates.length,
    deleted: 0,
    failed: 0,
    candidates,
  };
}
