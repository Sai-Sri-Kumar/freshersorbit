import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadTypeScriptModule(relativePath, dependencies = {}) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

const dateHelpers = loadTypeScriptModule("lib/helpers/date.ts");
const cleanup = loadTypeScriptModule("lib/expired-job-cleanup.ts", {
  "@/lib/helpers/date": dateHelpers,
});
const reconciliationMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/202611170001_expired_job_cleanup_reconciliation.sql"),
  "utf8",
);

let mockServiceClient;
let mockClientCreations = 0;
const routeSource = readFileSync(resolve(process.cwd(), "app/api/cron/expired-job-cleanup/route.ts"), "utf8");
const { outputText: routeOutput } = ts.transpileModule(routeSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const routeModule = { exports: {} };
const routeRequire = (id) => {
  if (id === "server-only") return {};
  if (id === "@/lib/expired-job-cleanup") return cleanup;
  if (id === "@/lib/supabase/cleanup-service") {
    return { createCleanupServiceClient: () => {
      mockClientCreations += 1;
      return mockServiceClient;
    } };
  }
  return require(id);
};
new Function("module", "exports", "require", routeOutput)(routeModule, routeModule.exports, routeRequire);

function candidate(overrides = {}) {
  return {
    job_id: "job-1",
    slug: "sample-job",
    title: "Sample Job",
    publication_status: "published",
    verification_status: "verified",
    published_at: "2026-01-01T00:00:00.000Z",
    verified_at: "2026-01-01T00:00:00.000Z",
    deadline: null,
    expires_at: "2026-10-01T12:00:00.000Z",
    effective_expiry: "2026-10-01T12:00:00.000Z",
    deletion_eligible_at: "2026-10-08T12:00:00.000Z",
    evaluated_at: "2026-10-10T12:00:00.000Z",
    eligible_for_deletion: true,
    ...overrides,
  };
}

function mockAuditTable(records = []) {
  return {
    from(tableName) {
      assert.equal(tableName, "expired_job_cleanup_audit");
      return {
        select() {
          return {
            eq(firstColumn, firstValue) {
              return {
                eq(secondColumn, secondValue) {
                  return {
                    maybeSingle: async () => {
                      const record = records.find((row) => row[firstColumn] === firstValue && row[secondColumn] === secondValue);
                      return { data: record ?? null, error: null };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

test("deadline-only expiry uses end of the Asia/Kolkata calendar date", () => {
  const job = candidate({ deadline: "2026-10-01", expires_at: null });
  assert.equal(
    cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T18:29:59.999Z")),
    false,
  );
  assert.equal(
    cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T18:30:00.000Z")),
    true,
  );
});

test("expires_at-only expiry is an exact timestamp", () => {
  const job = candidate({
    deadline: null,
    expires_at: "2026-10-01T12:00:00.000Z",
  });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T11:59:59.999Z")), false);
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T12:00:00.000Z")), true);
});

test("legacy published and verified job with a deadline qualifies when published_at is NULL", () => {
  const job = candidate({
    published_at: null,
    verified_at: null,
    deadline: "2026-10-01",
    expires_at: null,
  });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T18:30:00.000Z")), true);
});

test("dry-run result includes an eligible legacy deadline job with NULL publication timestamps", async () => {
  const legacyRow = candidate({
    published_at: null,
    verified_at: null,
    deadline: "2026-10-01",
    expires_at: null,
    effective_expiry: "2026-10-01T18:30:00.000Z",
    deletion_eligible_at: "2026-10-08T18:30:00.000Z",
    evaluated_at: "2026-10-09T00:00:00.000Z",
  });
  const report = await cleanup.collectExpiredJobCleanupDryRun(async () => [legacyRow]);
  assert.equal(report.eligible, 1);
  assert.equal(report.candidates[0].job_id, legacyRow.job_id);
  assert.equal(report.candidates[0].effective_expiry, legacyRow.effective_expiry);
  assert.equal(report.candidates[0].deletion_eligible_at, legacyRow.deletion_eligible_at);
});

test("legacy published and verified job with expires_at qualifies when published_at is NULL", () => {
  const job = candidate({
    published_at: null,
    verified_at: null,
    deadline: null,
    expires_at: "2026-10-01T12:00:00.000Z",
  });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T12:00:00.000Z")), true);
});

test("when both cutoffs exist, the earlier applicable cutoff controls", () => {
  const job = candidate({
    deadline: "2026-10-01",
    expires_at: "2026-10-01T12:00:00.000Z",
    effective_expiry: "2026-10-01T12:00:00.000Z",
  });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T11:59:59.999Z")), false);
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T12:00:00.000Z")), true);
});

test("seven complete days are required and the exact boundary is eligible", () => {
  const job = candidate({ deadline: null, expires_at: "2026-10-01T12:00:00.000Z" });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T11:59:59.999Z")), false);
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, new Date("2026-10-08T12:00:00.000Z")), true);
});

test("sub-millisecond values immediately before, at, and after the seven-day boundary are exact", () => {
  const job = candidate({
    deadline: null,
    expires_at: "2026-10-01T12:00:00.000123Z",
  });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, "2026-10-08T12:00:00.000122Z"), false);
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, "2026-10-08T12:00:00.000123Z"), true);
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(job, "2026-10-08T12:00:00.000124Z"), true);
});

test("dry-run cross-check preserves PostgreSQL microsecond eligibility boundaries", async () => {
  const expiry = "2026-10-01T12:00:00.000123Z";
  const eligibleAt = "2026-10-08T12:00:00.000123Z";
  for (const [evaluatedAt, eligible] of [
    ["2026-10-08T12:00:00.000122Z", false],
    [eligibleAt, true],
    ["2026-10-08T12:00:00.000124Z", true],
  ]) {
    const row = candidate({
      deadline: null,
      expires_at: expiry,
      effective_expiry: expiry,
      deletion_eligible_at: eligibleAt,
      evaluated_at: evaluatedAt,
      eligible_for_deletion: eligible,
    });
    const report = await cleanup.collectExpiredJobCleanupDryRun(async () => [row]);
    assert.equal(report.eligible, eligible ? 1 : 0);
  }
});

test("administrator expiry extension before cleanup moves eligibility later", () => {
  const extended = candidate({
    deadline: null,
    expires_at: "2026-10-20T12:00:00.000Z",
  });
  assert.equal(cleanup.isEligibleForExpiredJobCleanup(extended, new Date("2026-10-25T12:00:00.000Z")), false);
});

test("draft, unverified, needs-recheck, rejected, closed, and expired-without-date states are excluded", () => {
  const now = new Date("2026-10-10T12:00:00.000Z");
  for (const overrides of [
    { publication_status: "draft" },
    { verification_status: "unverified" },
    { verification_status: "needs_recheck" },
    { verification_status: "rejected" },
    { publication_status: "closed" },
    { deadline: null, expires_at: null },
  ]) {
    assert.equal(cleanup.isEligibleForExpiredJobCleanup(candidate(overrides), now), false);
  }
});

test("repeat dry runs are read-only and return stable candidate counts", async () => {
  const row = candidate();
  const readPage = async () => [row];
  const first = await cleanup.collectExpiredJobCleanupDryRun(readPage);
  const second = await cleanup.collectExpiredJobCleanupDryRun(readPage);
  assert.equal(first.examined, 1);
  assert.equal(first.eligible, 1);
  assert.equal(first.deleted, 0);
  assert.equal(second.eligible, first.eligible);
});

test("repeated deletion attempts are idempotent when the database reports the first record missing", async () => {
  let exists = true;
  const deleteOne = async () => {
    if (!exists) return { status: "not_found" };
    exists = false;
    return { status: "deleted", deletion_timestamp: "2026-10-10T12:00:00.000Z" };
  };
  const [first, second] = await Promise.all([
    cleanup.deleteEligibleExpiredJobs([candidate()], deleteOne),
    cleanup.deleteEligibleExpiredJobs([candidate()], deleteOne),
  ]);
  assert.equal(first.deleted + second.deleted, 1);
  assert.equal(first.skipped + second.skipped, 1);
});

test("committed deletion with a lost RPC response is reconciled from its audit row", async () => {
  const executionId = "execution-1";
  const audit = {
    job_id: "job-1",
    slug: "sample-job",
    effective_expiry: "2026-10-01T12:00:00.000123Z",
    deletion_timestamp: "2026-10-10T12:00:00.000456Z",
    execution_id: executionId,
  };
  let calls = 0;
  const result = await cleanup.reconcileCleanupDeletion(
    "job-1",
    executionId,
    async () => {
      calls += 1;
      throw new Error("response lost after commit");
    },
    async () => audit,
  );
  assert.equal(result.status, "deleted");
  assert.equal(result.slug, audit.slug);
  assert.equal(result.effective_expiry, audit.effective_expiry);
  assert.equal(result.deletion_timestamp, audit.deletion_timestamp);
  assert.equal(calls, 1);
});

test("a missing audit row after an ambiguous failure triggers one same-execution retry", async () => {
  const executionId = "execution-retry";
  let calls = 0;
  let inserts = 0;
  let audit = null;
  const result = await cleanup.reconcileCleanupDeletion(
    "job-1",
    executionId,
    async () => {
      calls += 1;
      assert.equal(executionId, "execution-retry");
      if (calls === 1) throw new Error("connection dropped before confirmation");
      inserts += 1;
      audit = {
        job_id: "job-1",
        slug: "sample-job",
        effective_expiry: "2026-10-01T12:00:00Z",
        deletion_timestamp: "2026-10-10T12:00:00Z",
        execution_id: executionId,
      };
      return { status: "deleted", deletion_timestamp: audit.deletion_timestamp };
    },
    async () => audit,
  );
  assert.equal(result.status, "deleted");
  assert.equal(calls, 2);
  assert.equal(inserts, 1);
});

test("repeating an execution returns its existing audit result without a second insert", async () => {
  const executionId = "execution-duplicate";
  let audit = null;
  let inserts = 0;
  const invoke = () => cleanup.reconcileCleanupDeletion(
    "job-1",
    executionId,
    async () => {
      if (audit) return { status: "deleted", deletion_timestamp: audit.deletion_timestamp };
      inserts += 1;
      audit = {
        job_id: "job-1",
        slug: "sample-job",
        effective_expiry: "2026-10-01T12:00:00Z",
        deletion_timestamp: "2026-10-10T12:00:00Z",
        execution_id: executionId,
      };
      return { status: "deleted", deletion_timestamp: audit.deletion_timestamp };
    },
    async () => audit,
  );
  assert.equal((await invoke()).status, "deleted");
  assert.equal((await invoke()).status, "deleted");
  assert.equal(inserts, 1);
});

test("missing audit evidence after failed RPC attempts is never reported as deleted", async () => {
  let calls = 0;
  await assert.rejects(
    cleanup.reconcileCleanupDeletion(
      "job-1",
      "execution-no-audit",
      async () => {
        calls += 1;
        throw new Error("database unavailable");
      },
      async () => null,
    ),
    /could not be reconciled/,
  );
  assert.equal(calls, 2);
});

test("an audit row for a different execution is not accepted as deletion evidence", async () => {
  const unrelatedAudit = {
    job_id: "job-1",
    slug: "sample-job",
    effective_expiry: "2026-10-01T12:00:00Z",
    deletion_timestamp: "2026-10-10T12:00:00Z",
    execution_id: "another-execution",
  };
  await assert.rejects(
    cleanup.reconcileCleanupDeletion(
      "job-1",
      "current-execution",
      async () => { throw new Error("lost response"); },
      async () => unrelatedAudit,
    ),
    /could not be reconciled/,
  );
});

test("forward migration grants audit SELECT only to service_role and preserves INSERT policy", () => {
  assert.match(reconciliationMigration, /REVOKE SELECT ON TABLE public\.expired_job_cleanup_audit FROM PUBLIC, anon, authenticated;/);
  assert.match(reconciliationMigration, /GRANT SELECT ON TABLE public\.expired_job_cleanup_audit TO service_role;/);
  assert.match(reconciliationMigration, /CREATE POLICY expired_job_cleanup_audit_service_read[\s\S]*FOR SELECT TO service_role[\s\S]*USING \(true\);/);
  assert.doesNotMatch(reconciliationMigration, /DROP POLICY IF EXISTS expired_job_cleanup_audit_service_insert/);
  assert.doesNotMatch(reconciliationMigration, /GRANT SELECT ON TABLE public\.expired_job_cleanup_audit TO PUBLIC/);
});

test("forward reconciliation migration does not modify the database deletion switch", () => {
  assert.doesNotMatch(
    reconciliationMigration,
    /(?:INSERT\s+INTO|UPDATE)\s+public\.expired_job_cleanup_config/i,
  );
});

test("forward migration reconciles the exact audit pair before checking the deletion switch", () => {
  const matchingJob = reconciliationMigration.indexOf("WHERE audit.job_id = p_job_id");
  const matchingExecution = reconciliationMigration.indexOf("AND audit.execution_id = p_execution_id", matchingJob);
  const returnPriorAudit = reconciliationMigration.indexOf("IF FOUND THEN", matchingExecution);
  const switchCheck = reconciliationMigration.indexOf("SELECT config.deletion_enabled", returnPriorAudit);
  const newDelete = reconciliationMigration.indexOf("DELETE FROM public.jobs", switchCheck);
  assert.ok(matchingJob >= 0 && matchingExecution > matchingJob);
  assert.ok(returnPriorAudit > matchingExecution && switchCheck > returnPriorAudit && newDelete > switchCheck);
  assert.match(reconciliationMigration, /v_cleanup_enabled IS NOT TRUE/);
});

test("forward migration preserves eligibility, row locking, foreign-key blocking, and transactional audit insertion", () => {
  assert.match(reconciliationMigration, /FOR UPDATE/);
  assert.match(reconciliationMigration, /publication_status::text NOT IN \('published', 'expired'\)/);
  assert.match(reconciliationMigration, /verification_status::text <> 'verified'/);
  assert.match(reconciliationMigration, /v_effective_expiry IS NULL/);
  assert.match(reconciliationMigration, /v_effective_expiry \+ INTERVAL '7 days' > v_now/);
  assert.match(reconciliationMigration, /confrelid = 'public\.jobs'::regclass/);
  const deleteIndex = reconciliationMigration.indexOf("DELETE FROM public.jobs");
  const auditInsertIndex = reconciliationMigration.indexOf("INSERT INTO public.expired_job_cleanup_audit", deleteIndex);
  assert.ok(deleteIndex >= 0 && auditInsertIndex > deleteIndex);
  assert.doesNotMatch(reconciliationMigration.slice(auditInsertIndex), /EXCEPTION\s+WHEN/i);
});

test("forward migration restricts deletion RPC execution to service_role", () => {
  assert.match(
    reconciliationMigration,
    /REVOKE ALL ON FUNCTION public\.delete_expired_job_if_eligible\(uuid, uuid\)\s+FROM PUBLIC, anon, authenticated;/,
  );
  assert.match(
    reconciliationMigration,
    /GRANT EXECUTE ON FUNCTION public\.delete_expired_job_if_eligible\(uuid, uuid\)\s+TO service_role;/,
  );
  assert.match(reconciliationMigration, /RETURNS TABLE \([\s\S]*result_status text,[\s\S]*dependency_constraint text/);
});

test("partial deletion RPC failures are reported per record while other jobs continue", async () => {
  const candidates = [candidate(), candidate({ job_id: "job-2", slug: "second" }), candidate({ job_id: "job-3", slug: "third" })];
  const report = await cleanup.deleteEligibleExpiredJobs(candidates, async (job) => {
    if (job.job_id === "job-2") throw new Error("simulated database failure");
    return { status: "deleted", deletion_timestamp: "2026-10-10T12:00:00.000Z" };
  }, 2);
  assert.equal(report.attempted, 3);
  assert.equal(report.deleted, 2);
  assert.equal(report.failed, 1);
  assert.equal(report.outcomes.find((outcome) => outcome.job_id === "job-2").status, "failed");
});

test("database recheck can skip a job whose expiry was extended after the dry run", async () => {
  const report = await cleanup.deleteEligibleExpiredJobs([candidate()], async () => ({ status: "not_eligible" }));
  assert.equal(report.deleted, 0);
  assert.equal(report.skipped, 1);
  assert.equal(report.outcomes[0].status, "not_eligible");
});

test("foreign-key dependent records are surfaced as blocked and never counted as deleted", async () => {
  const report = await cleanup.deleteEligibleExpiredJobs([candidate()], async () => ({
    status: "dependency_blocked",
    dependency_constraint: "applications_job_id_fkey",
  }));
  assert.equal(report.deleted, 0);
  assert.equal(report.blocked, 1);
  assert.equal(report.outcomes[0].dependency_constraint, "applications_job_id_fkey");
});

test("database kill switch refusal is reported separately from skips and failures", async () => {
  const report = await cleanup.deleteEligibleExpiredJobs([candidate()], async () => ({
    status: "deletion_disabled",
  }));
  assert.equal(report.deleted, 0);
  assert.equal(report.disabled, 1);
  assert.equal(report.failed, 0);
  assert.equal(report.skipped, 0);
  assert.equal(report.outcomes[0].status, "deletion_disabled");
});

test("dry run reports a database page failure instead of claiming completion", async () => {
  await assert.rejects(
    cleanup.collectExpiredJobCleanupDryRun(async () => {
      throw new Error("Simulated Supabase RPC failure");
    }),
    /Simulated Supabase RPC failure/,
  );
});

test("page scan uses a stable database evaluation timestamp and cursor batches", async () => {
  const firstPage = Array.from({ length: cleanup.EXPIRED_JOB_CLEANUP_BATCH_SIZE }, (_, index) =>
    candidate({ job_id: `job-${String(index).padStart(4, "0")}` }),
  );
  const secondPage = [candidate({ job_id: "job-next" })];
  const calls = [];
  const report = await cleanup.collectExpiredJobCleanupDryRun(async (cursor, evaluatedAt) => {
    calls.push({ cursor, evaluatedAt });
    return calls.length === 1 ? firstPage : secondPage;
  });
  assert.equal(report.examined, cleanup.EXPIRED_JOB_CLEANUP_BATCH_SIZE + 1);
  assert.equal(calls[0].cursor, null);
  assert.equal(calls[0].evaluatedAt, null);
  assert.equal(calls[1].cursor, firstPage.at(-1).job_id);
  assert.equal(calls[1].evaluatedAt, firstPage[0].evaluated_at);
});

test("API preserves deletion mode when the application kill switch is disabled", async () => {
  const previousSecret = process.env.CRON_SECRET;
  const previousDeleteFlag = process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
  process.env.CRON_SECRET = "test-cron-secret";
  process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = "false";
  mockClientCreations = 0;
  mockServiceClient = {};
  try {
    const response = await routeModule.exports.GET(new Request(
      "https://localhost/api/cron/expired-job-cleanup?mode=delete",
      { headers: { authorization: "Bearer test-cron-secret" } },
    ));
    const body = await response.json();
    assert.equal(response.status, 409);
    assert.equal(body.mode, "delete");
    assert.equal(body.deleted, 0);
    assert.equal(mockClientCreations, 0);
  } finally {
    if (previousSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previousSecret;
    if (previousDeleteFlag === undefined) delete process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
    else process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = previousDeleteFlag;
  }
});

test("API reports a database kill-switch refusal as disabled without claiming deletion", async () => {
  const previousSecret = process.env.CRON_SECRET;
  const previousDeleteFlag = process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
  process.env.CRON_SECRET = "test-cron-secret";
  process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = "true";
  mockServiceClient = {
    rpc: async (name, args) => {
      if (name === "get_expired_job_cleanup_candidates") return { data: [candidate()], error: null };
      return {
        data: [{
          result_status: "deletion_disabled",
          result_job_id: args.p_job_id,
          result_slug: "job-1",
          result_effective_expiry: "2026-10-01T12:00:00.000Z",
          result_deletion_timestamp: null,
          dependency_constraint: null,
        }],
        error: null,
      };
    },
  };
  try {
    const response = await routeModule.exports.GET(new Request(
      "https://localhost/api/cron/expired-job-cleanup?mode=delete",
      { headers: { authorization: "Bearer test-cron-secret" } },
    ));
    const body = await response.json();
    assert.equal(response.status, 409);
    assert.equal(body.mode, "delete");
    assert.equal(body.deleted, 0);
    assert.equal(body.disabled, 1);
    assert.equal(body.outcomes[0].status, "deletion_disabled");
  } finally {
    if (previousSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previousSecret;
    if (previousDeleteFlag === undefined) delete process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
    else process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = previousDeleteFlag;
  }
});

test("API rejects missing and incorrect cron authorization before creating the service client", async () => {
  const previousSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "test-cron-secret";
  mockClientCreations = 0;
  try {
    const missing = await routeModule.exports.GET(new Request(
      "https://localhost/api/cron/expired-job-cleanup",
    ));
    const incorrect = await routeModule.exports.GET(new Request(
      "https://localhost/api/cron/expired-job-cleanup",
      { headers: { authorization: "Bearer wrong-secret" } },
    ));
    assert.equal(missing.status, 401);
    assert.equal(incorrect.status, 401);
    assert.equal(mockClientCreations, 0);
  } finally {
    if (previousSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previousSecret;
  }
});

test("API reconciles a committed deletion when the deletion RPC response is lost", async () => {
  const previousSecret = process.env.CRON_SECRET;
  const previousDeleteFlag = process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
  const auditRecords = [];
  let rpcExecutionId;
  process.env.CRON_SECRET = "test-cron-secret";
  process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = "true";
  mockClientCreations = 0;
  mockServiceClient = {
    ...mockAuditTable(auditRecords),
    rpc: async (name, args) => {
      if (name === "get_expired_job_cleanup_candidates") return { data: [candidate()], error: null };
      rpcExecutionId = args.p_execution_id;
      auditRecords.push({
        job_id: args.p_job_id,
        slug: "sample-job",
        effective_expiry: "2026-10-01T12:00:00.000000Z",
        deletion_timestamp: "2026-10-10T12:00:00.000000Z",
        execution_id: args.p_execution_id,
      });
      return { data: null, error: new Error("response lost after transaction commit") };
    },
  };
  try {
    const response = await routeModule.exports.GET(new Request(
      "https://localhost/api/cron/expired-job-cleanup?mode=delete",
      { headers: { authorization: "Bearer test-cron-secret" } },
    ));
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.deleted, 1);
    assert.equal(body.outcomes[0].status, "deleted");
    assert.equal(body.outcomes[0].slug, "sample-job");
    assert.equal(body.outcomes[0].deletion_timestamp, auditRecords[0].deletion_timestamp);
    assert.equal(auditRecords.length, 1);
    assert.equal(auditRecords[0].execution_id, rpcExecutionId);
  } finally {
    if (previousSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previousSecret;
    if (previousDeleteFlag === undefined) delete process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
    else process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = previousDeleteFlag;
  }
});

test("API reports completed deletions and per-record failures in deletion mode", async () => {
  const previousSecret = process.env.CRON_SECRET;
  const previousDeleteFlag = process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
  process.env.CRON_SECRET = "test-cron-secret";
  process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = "true";

  const rows = Array.from({ length: 11 }, (_, index) => candidate({
    job_id: `job-${index}`,
    slug: `job-${index}`,
  }));
  mockServiceClient = {
    ...mockAuditTable(),
    rpc: async (name, args) => {
      if (name === "get_expired_job_cleanup_candidates") return { data: rows, error: null };
      if (name === "delete_expired_job_if_eligible" && args.p_job_id === "job-0") {
        return {
          data: [{
            result_status: "deleted",
            result_job_id: "job-0",
            result_slug: "job-0",
            result_effective_expiry: "2026-10-01T12:00:00.000Z",
            result_deletion_timestamp: "2026-10-10T12:00:00.000Z",
          }],
          error: null,
        };
      }
      if (name === "delete_expired_job_if_eligible" && args.p_job_id === "job-1") {
        return { data: null, error: new Error("simulated deletion failure") };
      }
      return {
        data: [{
          result_status: "not_eligible",
          result_job_id: args.p_job_id,
          result_slug: args.p_job_id,
          result_effective_expiry: "2026-10-01T12:00:00.000Z",
          result_deletion_timestamp: null,
          dependency_constraint: null,
        }],
        error: null,
      };
    },
  };

  try {
    const response = await routeModule.exports.GET(new Request(
      "https://localhost/api/cron/expired-job-cleanup?mode=delete",
      { headers: { authorization: "Bearer test-cron-secret" } },
    ));
    const body = await response.json();
    assert.equal(response.status, 207);
    assert.equal(body.mode, "delete");
    assert.equal(body.deleted, 1);
    assert.equal(body.failed, 1);
    assert.equal(body.attempted, 11);
    assert.equal(body.outcomes.find((outcome) => outcome.job_id === "job-0").status, "deleted");
    assert.equal(body.outcomes.find((outcome) => outcome.job_id === "job-1").status, "failed");
  } finally {
    if (previousSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previousSecret;
    if (previousDeleteFlag === undefined) delete process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED;
    else process.env.EXPIRED_JOB_CLEANUP_DELETE_ENABLED = previousDeleteFlag;
  }
});

