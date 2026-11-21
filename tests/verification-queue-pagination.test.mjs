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

const fixedNow = new Date("2026-11-15T20:00:00.000Z");
const { getVerificationQueueData, VERIFICATION_QUEUE_PAGE_SIZE } = loadTypeScriptModule(
  "app/admin/verification-queue/queries.ts",
  { "@/lib/helpers/date": { todayKolkata: () => "2026-11-16" } },
);

function makeJob(index, overrides = {}) {
  return {
    id: `job-${String(index).padStart(4, "0")}`,
    title: `Engineer ${index}`,
    slug: `engineer-${index}`,
    company_name: `Company ${index}`,
    location: "Hyderabad",
    employment_type: "full_time",
    eligibility: null,
    skills: [],
    role_description: null,
    key_responsibilities: null,
    salary_min: null,
    salary_max: null,
    salary_currency: "INR",
    salary_disclosed: false,
    deadline: null,
    source_url: null,
    application_url: null,
    publication_status: "draft",
    verification_status: "verified",
    verified_at: null,
    published_at: null,
    date_posted: null,
    expires_at: null,
    created_at: new Date(Date.UTC(2026, 0, 1) + index * 60_000).toISOString(),
    updated_at: null,
    ...overrides,
  };
}

function makeClient(jobs) {
  const requests = [];
  class Query {
    constructor() {
      this.filters = [];
      this.orders = [];
      this.selection = null;
      this.rangeValue = null;
    }
    select(columns, options = {}) { this.selection = { columns, options }; return this; }
    eq(column, value) { this.filters.push((job) => job[column] === value); return this; }
    gte(column, value) { this.filters.push((job) => job[column] !== null && job[column] >= value); return this; }
    lte(column, value) { this.filters.push((job) => job[column] !== null && job[column] <= value); return this; }
    or(expression) { this.filters.push((job) => matchesOr(job, expression)); return this; }
    order(column, options = {}) { this.orders.push({ column, ascending: options.ascending !== false }); return this; }
    range(from, to) { this.rangeValue = [from, to]; return this; }
    execute() {
      let rows = jobs.filter((job) => this.filters.every((filter) => filter(job)));
      for (const order of [...this.orders].reverse()) {
        rows = [...rows].sort((a, b) => {
          const value = String(a[order.column] ?? "").localeCompare(String(b[order.column] ?? ""));
          return order.ascending ? value : -value;
        });
      }
      const count = rows.length;
      const data = this.selection.options.head
        ? null
        : this.rangeValue
          ? rows.slice(this.rangeValue[0], this.rangeValue[1] + 1)
          : rows;
      return { data, count: this.selection.options.count ? count : null, error: null };
    }
    then(resolvePromise, rejectPromise) {
      requests.push(this);
      return Promise.resolve(this.execute()).then(resolvePromise, rejectPromise);
    }
  }
  return { client: { from: (table) => { assert.equal(table, "jobs"); return new Query(); } }, requests };
}

function expired(job) {
  return (job.deadline !== null && job.deadline < "2026-11-16") ||
    (job.expires_at !== null && job.expires_at <= fixedNow.toISOString());
}

function matchesOr(job, expression) {
  if (expression.startsWith("and(or(title.ilike.")) {
    const match = /^and\((or\(title\.ilike\..*?\)),(or\(deadline\.lt\..*?\))\)$/.exec(expression);
    if (!match) throw new Error(`Unexpected combined PostgREST filter: ${expression}`);
    return matchesOr(job, match[1].slice(3, -1)) && matchesOr(job, match[2].slice(3, -1));
  }
  if (expression.startsWith("title.ilike.")) {
    const term = /title\.ilike\."%(.*)%",company_name\.ilike\."%(.*)%"/.exec(expression)?.[1] ?? "";
    return job.title.toLowerCase().includes(term.toLowerCase()) || job.company_name.toLowerCase().includes(term.toLowerCase());
  }
  if (expression.includes("verification_status.neq.rejected")) {
    if (job.verification_status === "rejected") return false;
    const approaching = job.deadline !== null && job.deadline >= "2026-11-16" && job.deadline <= "2026-11-18";
    const needsVerification = job.verification_status !== "verified";
    return needsVerification || approaching || expired(job);
  }
  return expired(job);
}

test("pagination returns all records across pages with stable ordering and exact filtered counts", async () => {
  const jobs = Array.from({ length: 47 }, (_, index) => makeJob(index));
  jobs[46].created_at = jobs[45].created_at;
  const { client, requests } = makeClient(jobs);
  const first = await getVerificationQueueData(client, { page: 1, search: "", category: "all", now: fixedNow });
  const second = await getVerificationQueueData(client, { page: 2, search: "", category: "all", now: fixedNow });
  const third = await getVerificationQueueData(client, { page: 3, search: "", category: "all", now: fixedNow });
  const ids = [...first.jobs, ...second.jobs, ...third.jobs].map((job) => job.id);

  assert.equal(VERIFICATION_QUEUE_PAGE_SIZE, 20);
  assert.equal(first.totalCount, 47);
  assert.equal(first.jobs.length, 20);
  assert.equal(second.jobs.length, 20);
  assert.equal(third.jobs.length, 7);
  assert.equal(new Set(ids).size, 47);
  assert.deepEqual(ids.slice(0, 3), ["job-0045", "job-0046", "job-0044"]);
  const pageQueries = requests.filter((query) => query.rangeValue !== null);
  assert.deepEqual(pageQueries.map((query) => query.rangeValue), [[0, 19], [20, 39], [40, 59]]);
  assert.equal(pageQueries[0].orders[1].column, "id");
});

test("search reaches matching jobs beyond the first page and combines with category filters", async () => {
  const jobs = Array.from({ length: 52 }, (_, index) => makeJob(index));
  jobs[50] = makeJob(50, { title: "Rare Needle Role", verification_status: "unverified" });
  jobs[51] = makeJob(51, { title: "Rare Needle Role", verification_status: "verified" });
  const { client } = makeClient(jobs);

  const searched = await getVerificationQueueData(client, { page: 1, search: "needle", category: "all", now: fixedNow });
  assert.equal(searched.totalCount, 2);
  assert.deepEqual(searched.jobs.map((job) => job.id), ["job-0051", "job-0050"]);

  const combined = await getVerificationQueueData(client, { page: 1, search: "needle", category: "needs-verification", now: fixedNow });
  assert.equal(combined.totalCount, 1);
  assert.equal(combined.jobs[0].id, "job-0050");
});

test("search and the Expired category are combined as independent server-side OR groups", async () => {
  const jobs = [
    makeJob(1, { title: "Needle expired role", deadline: "2026-11-15" }),
    makeJob(2, { title: "Needle current role" }),
    makeJob(3, { title: "Other expired role", deadline: "2026-11-15" }),
  ];
  const { client } = makeClient(jobs);
  const result = await getVerificationQueueData(client, { page: 1, search: "needle", category: "expired", now: fixedNow });
  assert.equal(result.totalCount, 1);
  assert.equal(result.jobs[0].id, "job-0001");
});

test("category filters and all queue metrics count the complete dataset", async () => {
  const jobs = Array.from({ length: 55 }, (_, index) => makeJob(index));
  jobs[1] = makeJob(1, { verification_status: "unverified" });
  jobs[2] = makeJob(2, { verification_status: "needs_recheck" });
  jobs[3] = makeJob(3, { verification_status: "rejected", deadline: "2026-11-17" });
  jobs[4] = makeJob(4, { deadline: "2026-11-18" });
  jobs[5] = makeJob(5, { deadline: "2026-11-15" });
  jobs[6] = makeJob(6, { expires_at: "2026-11-15T19:59:59.000Z" });
  const { client, requests } = makeClient(jobs);

  const needsRecheck = await getVerificationQueueData(client, { page: 1, search: "", category: "needs-recheck", now: fixedNow });
  const deadlineSoon = await getVerificationQueueData(client, { page: 1, search: "", category: "deadline-approaching", now: fixedNow });
  const expiredResults = await getVerificationQueueData(client, { page: 1, search: "", category: "expired", now: fixedNow });

  assert.equal(needsRecheck.totalCount, 1);
  assert.equal(needsRecheck.jobs[0].id, "job-0002");
  assert.equal(deadlineSoon.totalCount, 2);
  assert.deepEqual(deadlineSoon.jobs.map((job) => job.id), ["job-0004", "job-0003"]);
  assert.equal(expiredResults.totalCount, 2);
  assert.deepEqual(expiredResults.jobs.map((job) => job.id), ["job-0006", "job-0005"]);

  assert.deepEqual(expiredResults.metrics, {
    attentionCount: 5,
    verificationCount: 1,
    deadlineCount: 2,
    expiredCount: 2,
  });
  assert.equal(requests.filter((query) => query.selection.options.head).length, 12);
});

test("empty and out-of-range pages return no rows while retaining exact result counts", async () => {
  const jobs = Array.from({ length: 23 }, (_, index) => makeJob(index));
  const { client } = makeClient(jobs);
  const empty = await getVerificationQueueData(client, { page: 1, search: "missing", category: "all", now: fixedNow });
  const beyond = await getVerificationQueueData(client, { page: 8, search: "", category: "all", now: fixedNow });
  assert.equal(empty.totalCount, 0);
  assert.equal(empty.jobs.length, 0);
  assert.equal(beyond.totalCount, 23);
  assert.equal(beyond.jobs.length, 0);
});

test("route clamps out-of-range pages and preserves admin authorization; actions refresh server data", () => {
  const route = readFileSync(resolve(process.cwd(), "app/admin/verification-queue/page.tsx"), "utf8");
  const client = readFileSync(resolve(process.cwd(), "app/admin/verification-queue/components/VerificationQueueClient.tsx"), "utf8");
  assert.match(route, /supabase\.auth\.getUser\(\)/);
  assert.match(route, /from\("admin_users"\)/);
  assert.match(route, /if \(page > totalPages\)/);
  assert.match(route, /redirect\(queueUrl\(search, category, totalPages\)\)/);
  assert.match(client, /onUpdateJob=\{updateJob\}/);
  assert.match(client, /const updateJob = \(updated: Job\)/);
  assert.match(client, /router\.refresh\(\)/);
  assert.match(client, /initialJobs/);
});
