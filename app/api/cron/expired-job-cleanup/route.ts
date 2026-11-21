import "server-only";

import { timingSafeEqual, randomUUID } from "node:crypto";
import {
  collectExpiredJobCleanupDryRun,
  deleteEligibleExpiredJobs,
  EXPIRED_JOB_CLEANUP_BATCH_SIZE,
  reconcileCleanupDeletion,
  type CleanupDeleteOutcome,
  type CleanupDeletionReport,
  type CleanupRpcRow,
} from "@/lib/expired-job-cleanup";
import { createCleanupServiceClient } from "@/lib/supabase/cleanup-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hasValidCronAuthorization(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return false;

  const provided = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ error: "Cleanup endpoint is not configured." }, { status: 503 });
  }
  if (!hasValidCronAuthorization(request, secret)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const executionId = randomUUID();
  const requestedMode = new URL(request.url).searchParams.get("mode");
  const isDeletionMode = requestedMode === "delete";
  const deleteEnabled = process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED === "true";
  if (isDeletionMode && !deleteEnabled) {
    return Response.json({
      execution_id: executionId,
      mode: "delete",
      complete: false,
      deletion_enabled: false,
      examined: 0,
      eligible: 0,
      attempted: 0,
      deleted: 0,
      failed: 0,
      skipped: 0,
      blocked: 0,
      disabled: 0,
      outcomes: [],
      error: "Permanent deletion is disabled pending explicit review and approval.",
    }, { status: 409, headers: { "Cache-Control": "no-store" } });
  }

  let examined = 0;
  let candidates: Awaited<ReturnType<typeof collectExpiredJobCleanupDryRun>>["candidates"] = [];
  const deletionProgress: { current: CleanupDeletionReport | null } = { current: null };
  let deletionStarted = false;
  const loggedDeletionIds = new Set<string>();

  try {
    const supabase = createCleanupServiceClient();
    const report = await collectExpiredJobCleanupDryRun(async (cursor, evaluatedAt) => {
      const { data, error } = await supabase.rpc("get_expired_job_cleanup_candidates", {
        p_after_job_id: cursor,
        p_batch_size: EXPIRED_JOB_CLEANUP_BATCH_SIZE,
        p_as_of: evaluatedAt,
      });

      if (error) throw error;
      return (data ?? []) as CleanupRpcRow[];
    }, (nextExamined, nextCandidates) => {
      examined = nextExamined;
      candidates = nextCandidates;
    });

    if (isDeletionMode && deleteEnabled) {
      deletionStarted = true;
      const deletionReport = await deleteEligibleExpiredJobs(report.candidates, async (candidate) => {
        const callDeleteRpc = async () => {
          const { data, error } = await supabase.rpc("delete_expired_job_if_eligible", {
            p_job_id: candidate.job_id,
            p_execution_id: executionId,
          });
          if (error) throw error;
          const result = Array.isArray(data) ? data[0] : null;
          if (!result || typeof result.result_status !== "string") {
            throw new Error("Cleanup deletion RPC returned an invalid result.");
          }
          if (!["deleted", "not_found", "not_eligible", "dependency_blocked", "deletion_disabled"].includes(result.result_status)) {
            throw new Error("Cleanup deletion RPC returned an unknown result.");
          }

          return {
            status: result.result_status as "deleted" | "not_found" | "not_eligible" | "dependency_blocked" | "deletion_disabled",
            deletion_timestamp: result.result_deletion_timestamp,
            dependency_constraint: result.dependency_constraint,
            slug: result.result_slug,
            effective_expiry: result.result_effective_expiry,
          };
        };

        const findAudit = async () => {
          const { data, error } = await supabase
            .from("expired_job_cleanup_audit")
            .select("job_id, slug, effective_expiry, deletion_timestamp, execution_id")
            .eq("job_id", candidate.job_id)
            .eq("execution_id", executionId)
            .maybeSingle();
          if (error) throw error;
          return data;
        };

        return reconcileCleanupDeletion(candidate.job_id, executionId, callDeleteRpc, findAudit);
      }, 10, (progress) => {
        deletionProgress.current = progress;
        for (const outcome of progress.outcomes) {
          if (outcome.status !== "deleted" || loggedDeletionIds.has(outcome.job_id)) continue;
          loggedDeletionIds.add(outcome.job_id);
          try {
            console.info(JSON.stringify({
              event: "expired_job_deleted",
              execution_id: executionId,
              job_id: outcome.job_id,
              slug: outcome.slug,
              effective_expiry: outcome.effective_expiry,
              deletion_timestamp: outcome.deletion_timestamp,
            }));
          } catch {
            // The transactional database audit is authoritative; logging must not
            // turn an already committed deletion into a reported failure.
          }
        }
      });

      const result = {
        execution_id: executionId,
        mode: "delete" as const,
        complete: true,
        examined: report.examined,
        eligible: report.eligible,
        ...deletionReport,
      };
      try {
        console.info(JSON.stringify({ event: "expired_job_cleanup", ...result }));
      } catch {
        // Keep the response accurate even if the hosting log sink is unavailable.
      }
      return Response.json(result, {
        status: deletionReport.failed > 0 || deletionReport.blocked > 0 || (deletionReport.disabled > 0 && deletionReport.deleted > 0)
          ? 207
          : deletionReport.disabled > 0 ? 409 : 200,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const result = {
      execution_id: executionId,
      mode: "dry-run" as const,
      complete: true,
      ...report,
    };
    console.info(JSON.stringify({ event: "expired_job_cleanup", ...result }));
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const errorCode = typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : isDeletionMode ? "cleanup_delete_failed" : "cleanup_dry_run_failed";
    const completedOutcomes = deletionProgress.current?.outcomes ?? [];
    const completedIds = new Set(completedOutcomes.map((outcome) => outcome.job_id));
    const unprocessedOutcomes: CleanupDeleteOutcome[] = isDeletionMode && deletionStarted
      ? candidates
          .filter((candidate) => !completedIds.has(candidate.job_id))
          .map((candidate) => ({
            ...candidate,
            status: "failed",
            error: "Execution stopped before this record was processed.",
          }))
      : [];
    const deletionOutcomes = [...completedOutcomes, ...unprocessedOutcomes];
    const result = isDeletionMode
      ? {
          execution_id: executionId,
          mode: "delete" as const,
          complete: false,
          execution_failed: true,
          examined,
          eligible: candidates.length,
          attempted: deletionProgress.current?.attempted ?? completedOutcomes.length,
          deleted: deletionProgress.current?.deleted ?? 0,
          failed: deletionStarted
            ? deletionOutcomes.filter((outcome) => outcome.status === "failed").length
            : 1,
          skipped: deletionProgress.current?.skipped ?? 0,
          blocked: deletionProgress.current?.blocked ?? 0,
          disabled: deletionProgress.current?.disabled ?? 0,
          outcomes: deletionOutcomes,
          error: "Deletion run did not complete. Completed deletions and remaining failures are listed.",
        }
      : {
      execution_id: executionId,
      mode: "dry-run" as const,
      complete: false,
      examined,
      eligible: candidates.length,
      deleted: 0 as const,
      failed: 1,
      candidates,
      error: "Candidate scan did not complete; no records were changed.",
    };
    try {
      console.error(JSON.stringify({ event: "expired_job_cleanup", ...result, error_code: errorCode }));
    } catch {
      // Response data remains authoritative if the log sink is unavailable.
    }
    return Response.json(result, {
      status: isDeletionMode && deletionProgress.current?.deleted ? 207 : 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
