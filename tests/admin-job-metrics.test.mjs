import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadTypeScriptModule(relativePath, mocks = {}) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loadedModule = { exports: {} };
  const mockRequire = (specifier) => {
    if (specifier in mocks) return mocks[specifier];
    return require(specifier);
  };
  new Function("require", "module", "exports", outputText)(mockRequire, loadedModule, loadedModule.exports);
  return loadedModule.exports;
}

const { fetchAdminDashboardData, fetchAdminJobsMetrics } = loadTypeScriptModule(
  "lib/admin-job-metrics.ts",
  { "@/lib/helpers/date": { todayKolkata: (now) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now) } },
);

function makeJob(index, overrides = {}) {
  return {
    id: `job-${String(index).padStart(4, "0")}`,
    slug: `job-${index}`,
    title: `Job ${index}`,
    company_name: "Example Co",
    location: "Hyderabad",
    employment_type: "full_time",
    publication_status: "published",
    verification_status: "verified",
    deadline: null,
    expires_at: null,
    created_at: new Date(Date.UTC(2025, 0, 1) + index * 60_000).toISOString(),
    ...overrides,
  };
}

function makeClient(rows, { failCountFor } = {}) {
  const requests = [];

  class Query {
    constructor() {
      this.filters = [];
      this.filterLabels = [];
      this.orders = [];
      this.selection = null;
      this.limitValue = null;
    }
    select(columns, options) { this.selection = { columns, options }; return this; }
    eq(column, value) { this.filterLabels.push(`${column}.eq.${value}`); this.filters.push((row) => row[column] === value); return this; }
    or(expression) { this.filterLabels.push(expression); this.filters.push((row) => matchesOr(row, expression)); return this; }
    order(column, options = {}) { this.orders.push({ column, ascending: options.ascending !== false }); return this; }
    limit(value) { this.limitValue = value; return this; }
    execute() {
      const filtered = rows.filter((row) => this.filters.every((filter) => filter(row)));
      const head = this.selection?.options?.head === true;
      const countQuery = this.selection?.options?.count === "exact";
      const label = this.filterLabels.join(" ");
      if (head && failCountFor && label.includes(failCountFor)) {
        return { data: null, count: null, error: { message: "simulated count failure" } };
      }
      if (countQuery) return { data: null, count: filtered.length, error: null };

      let ordered = [...filtered];
      for (const order of [...this.orders].reverse()) {
        ordered.sort((a, b) => {
          const compared = String(a[order.column] ?? "").localeCompare(String(b[order.column] ?? ""));
          return order.ascending ? compared : -compared;
        });
      }
      const responseCap = this.limitValue ?? 1000;
      return { data: ordered.slice(0, responseCap), error: null };
    }
    then(resolvePromise, rejectPromise) {
      requests.push(this);
      return Promise.resolve(this.execute()).then(resolvePromise, rejectPromise);
    }
  }

  return {
    requests,
    client: { from: (table) => { assert.equal(table, "jobs"); return new Query(); } },
  };
}

function matchesOr(row, expression) {
  if (expression.startsWith("verification_status.eq.unverified")) {
    const [, start, end] = /deadline\.gte\.(\d{4}-\d{2}-\d{2}),deadline\.lte\.(\d{4}-\d{2}-\d{2})/.exec(expression) ?? [];
    const upcoming = Boolean(row.deadline && start && end && row.deadline >= start && row.deadline <= end);
    return row.verification_status === "unverified" || upcoming;
  }

  const startDate = /deadline\.lt\.(\d{4}-\d{2}-\d{2})/.exec(expression)?.[1];
  const expiresOperator = /expires_at\.(lt|lte)\.(\S+)/.exec(expression);
  const expiresAt = expiresOperator?.[2];
  const hasPassedDeadline = Boolean(row.deadline && startDate && row.deadline < startDate);
  const hasPassedExpiry = Boolean(row.expires_at && expiresAt && expiresOperator && (
    expiresOperator[1] === "lt" ? row.expires_at < expiresAt : row.expires_at <= expiresAt
  ));
  return (expression.startsWith("publication_status.eq.expired") && row.publication_status === "expired") || hasPassedDeadline || hasPassedExpiry;
}

const fixedNow = new Date("2026-11-15T20:00:00.000Z"); // 16 Nov, 01:30 Asia/Kolkata

test("dashboard counts exceed API row cap while fetching only six recent and three priority rows", async () => {
  const rows = Array.from({ length: 1305 }, (_, index) => makeJob(index));
  rows[0] = makeJob(0, { verification_status: "unverified" });
  rows.push(makeJob(1305, { verification_status: "unverified", created_at: "2024-01-01T00:00:00.000Z" }));
  rows.push(makeJob(1306, { deadline: "2026-11-15" }));
  rows.push(makeJob(1307, { expires_at: "2026-11-15T19:59:59.000Z" }));
  rows.push(makeJob(1308, { deadline: "2026-11-16" }));
  const { client, requests } = makeClient(rows);

  const result = await fetchAdminDashboardData(client, fixedNow);

  assert.equal(result.metrics.total, 1309);
  assert.equal(result.metrics.unverified, 2);
  assert.equal(result.metrics.expired, 2);
  assert.equal(result.recentJobs.length, 6);
  assert.deepEqual(result.recentJobs.map((job) => job.id), [
    "job-1308", "job-1307", "job-1306", "job-1304", "job-1303", "job-1302",
  ]);
  assert.equal(result.attentionJobs.length, 3);
  assert.equal(result.attentionJobs.some((job) => job.id === "job-0000"), true);
  assert.equal(result.attentionJobs.some((job) => job.id === "job-1305"), true);
  assert.equal(result.errors.length, 0);
  assert.equal(requests.filter((query) => query.selection?.options?.head).length, 5);
  assert.ok(requests.filter((query) => query.selection?.options?.head !== true).every((query) => query.limitValue !== null));
});

test("dashboard expiry count uses Kolkata date boundary and exact expires_at instant", async () => {
  const rows = [
    makeJob(1, { deadline: "2026-11-15" }),
    makeJob(2, { deadline: "2026-11-16" }),
    makeJob(3, { expires_at: "2026-11-15T19:59:59.999Z" }),
    makeJob(4, { expires_at: "2026-11-15T20:00:00.001Z" }),
  ];
  const { client } = makeClient(rows);
  const result = await fetchAdminDashboardData(client, fixedNow);
  assert.equal(result.metrics.expired, 2);
});

test("admin jobs metrics use database-wide exact counts including expired status and expiry cutoffs", async () => {
  const rows = Array.from({ length: 1205 }, (_, index) => makeJob(index));
  rows[0] = makeJob(0, { publication_status: "draft", verification_status: "unverified" });
  rows[1] = makeJob(1, { publication_status: "closed" });
  rows[2] = makeJob(2, { publication_status: "expired" });
  rows[3] = makeJob(3, { deadline: "2026-11-15" });
  rows[4] = makeJob(4, { expires_at: "2026-11-15T19:00:00.000Z" });
  rows[5] = makeJob(5, { expires_at: fixedNow.toISOString() });
  rows[6] = makeJob(6, { deadline: "2026-11-16" });
  const { client, requests } = makeClient(rows);

  const metrics = await fetchAdminJobsMetrics(client, fixedNow);

  assert.equal(metrics.total, 1205);
  assert.equal(metrics.published, 1202);
  assert.equal(metrics.unverified, 1);
  assert.equal(metrics.drafts, 1);
  assert.equal(metrics.closed, 1);
  assert.equal(metrics.expired, 3);
  assert.equal(metrics.errors.length, 0);
  assert.equal(requests.length, 6);
  assert.ok(requests.every((query) => query.selection.options.head && query.selection.options.count === "exact"));
});

test("count query failures remain visible and do not become zero metrics", async () => {
  const { client } = makeClient([makeJob(1)], { failCountFor: "publication_status.eq.published" });
  const result = await fetchAdminDashboardData(client, fixedNow);
  assert.equal(result.metrics.published, null);
  assert.ok(result.errors.some((error) => error.includes("simulated count failure")));
});

test("admin authorization and existing paginated job-table query remain in place", () => {
  const dashboard = readFileSync(resolve(process.cwd(), "app/admin/page.tsx"), "utf8");
  const jobsPage = readFileSync(resolve(process.cwd(), "app/admin/jobs/page.tsx"), "utf8");
  assert.match(dashboard, /supabase\.auth\.getUser\(\)/);
  assert.match(dashboard, /from\("admin_users"\)/);
  assert.match(jobsPage, /supabase\.auth\.getUser\(\)/);
  assert.match(jobsPage, /from\("admin_users"\)/);
  assert.match(jobsPage, /query\.range\(fromIndex, toIndex\)/);
  assert.match(jobsPage, /count: "exact"/);
});
