import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadTypeScriptModule(relativePath) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const loadedModule = { exports: {} };
  new Function("module", "exports", outputText)(loadedModule, loadedModule.exports);
  return loadedModule.exports;
}

const dates = loadTypeScriptModule("lib/helpers/date.ts");
const publication = loadTypeScriptModule("lib/job-publication.ts");

const publicationTarget = {
  publication_status: "published",
  verification_status: "verified",
  deadline: null,
  expires_at: null,
};

test("first public transition records timestamp and persists a 30-day expiry", () => {
  const now = new Date("2026-01-01T12:00:00.000Z");
  const update = publication.getPublicationLifecycleUpdate(
    { publication_status: "draft", verification_status: "verified", published_at: null },
    publicationTarget,
    now,
  );

  assert.equal(update.published_at, now.toISOString());
  assert.equal(update.expires_at, "2026-01-31T12:00:00.000Z");
});

test("edits and republishing preserve an existing publication timestamp and expiry", () => {
  const current = {
    publication_status: "closed",
    verification_status: "verified",
    published_at: "2025-01-01T00:00:00.000Z",
    deadline: null,
  };
  const explicitExpiryTarget = { ...publicationTarget, expires_at: "2026-05-01T00:00:00.000Z" };

  assert.deepEqual(
    publication.getPublicationLifecycleUpdate(current, explicitExpiryTarget, new Date("2026-01-01T00:00:00Z")),
    {},
  );

  const noExpiryTarget = publication.getPublicationLifecycleUpdate(current, publicationTarget);
  assert.equal(noExpiryTarget.published_at, undefined);
  assert.equal(noExpiryTarget.expires_at, "2025-01-31T00:00:00.000Z");
});

test("ordinary edits to already-public jobs do not recalculate missing expiry", () => {
  const update = publication.getPublicationLifecycleUpdate(
    {
      publication_status: "published",
      verification_status: "verified",
      published_at: "2026-01-01T12:00:00.000Z",
      deadline: null,
    },
    publicationTarget,
    new Date("2026-01-10T12:00:00.000Z"),
  );

  assert.deepEqual(update, {});
});

test("editing an existing explicit expiry does not replace its stored cutoff", () => {
  const storedExpiry = "2026-04-01T12:00:00.000Z";
  const update = publication.getPublicationLifecycleUpdate(
    {
      publication_status: "published",
      verification_status: "verified",
      published_at: "2026-01-01T12:00:00.000Z",
      deadline: null,
    },
    { ...publicationTarget, expires_at: storedExpiry },
    new Date("2026-02-01T12:00:00.000Z"),
  );

  assert.deepEqual(update, {});
  assert.equal(storedExpiry, "2026-04-01T12:00:00.000Z");
});

test("employer deadline and explicitly supplied admin expiry prevent default replacement", () => {
  const current = { publication_status: "draft", verification_status: "verified", published_at: null };
  const now = new Date("2026-01-01T12:00:00.000Z");
  const deadlineTarget = { ...publicationTarget, deadline: "2026-02-01" };
  const explicitExpiry = "2026-02-15T12:00:00.000Z";

  assert.deepEqual(publication.getPublicationLifecycleUpdate(current, deadlineTarget, now), {
    published_at: now.toISOString(),
  });
  assert.deepEqual(publication.getPublicationLifecycleUpdate(
    current,
    { ...publicationTarget, expires_at: explicitExpiry },
    now,
  ), { published_at: now.toISOString() });
});

test("legacy re-verification preserves unknown publication time", () => {
  const current = {
    publication_status: "published",
    verification_status: "needs_recheck",
    published_at: null,
    deadline: null,
  };
  assert.equal(publication.isLegacyReverificationWithoutPublicationDate(current), true);

  const update = publication.getPublicationLifecycleUpdate(
    current,
    { ...publicationTarget, deadline: "2026-12-31" },
    new Date("2026-01-01T00:00:00Z"),
    { preserveUnknownPublishedAt: true },
  );
  assert.deepEqual(update, {});
});

test("unknown publication history requires an explicit cutoff when no deadline exists", () => {
  assert.equal(publication.requiresExplicitExpiry(publicationTarget, null), true);
  assert.equal(publication.requiresExplicitExpiry({ ...publicationTarget, deadline: "2026-12-31" }, null), false);
  assert.equal(publication.requiresExplicitExpiry({ ...publicationTarget, expires_at: "2026-12-31T00:00:00Z" }, null), false);
  assert.equal(publication.requiresExplicitExpiry(publicationTarget, "2026-01-01T00:00:00Z"), false);
});

test("removing a deadline uses the known original publication timestamp", () => {
  const update = publication.getPublicationLifecycleUpdate(
    {
      publication_status: "published",
      verification_status: "verified",
      published_at: "2026-01-01T12:00:00.000Z",
      deadline: "2026-02-15",
    },
    publicationTarget,
    new Date("2026-02-01T12:00:00.000Z"),
  );
  assert.equal(update.published_at, undefined);
  assert.equal(update.expires_at, "2026-01-31T12:00:00.000Z");
});

test("earlier deadline controls state and countdown when both cutoffs exist", () => {
  const job = {
    publication_status: "published",
    verification_status: "verified",
    deadline: "2026-02-10",
  };
  const info = dates.getExpiryRemainingInfo(
    "2026-02-13T00:00:00.000Z",
    job,
    new Date("2026-02-10T12:00:00.000Z"),
  );
  assert.equal(info.state, "expiring_soon");
  assert.equal(info.text, "Application deadline today");

  const afterDeadline = dates.getExpiryRemainingInfo(
    "2026-02-13T00:00:00.000Z",
    job,
    new Date("2026-02-10T18:30:00.000Z"),
  );
  assert.equal(afterDeadline.state, "expired");
  assert.equal(afterDeadline.text, "Application deadline passed");
});

test("earlier admin expiry controls when it precedes the employer deadline", () => {
  const job = {
    publication_status: "published",
    verification_status: "verified",
    deadline: "2026-02-20",
  };
  const now = new Date("2026-02-10T12:00:00.000Z");
  const info = dates.getExpiryRemainingInfo("2026-02-10T13:00:00.000Z", job, now);
  assert.equal(info.state, "expiring_soon");
  assert.equal(info.text, "Expires in < 1h");

  const expired = dates.getExpiryRemainingInfo(
    "2026-02-10T11:00:00.000Z",
    job,
    now,
  );
  assert.equal(expired.state, "expired");
  assert.match(expired.text, /^Expired today$/);
  assert.doesNotMatch(expired.text, /remaining|in \d/);
});

test("deadline-only jobs sort by effective expiry with stable ties and nulls last", () => {
  const jobs = [
    { id: "c", created_at: "2026-01-01T00:00:00Z", deadline: null, expires_at: null },
    { id: "b", created_at: "2026-01-02T00:00:00Z", deadline: "2026-02-12", expires_at: null },
    { id: "a", created_at: "2026-01-03T00:00:00Z", deadline: "2026-02-11", expires_at: "2026-02-12T00:00:00Z" },
  ];

  const earliest = [...jobs].sort((a, b) => dates.compareJobsByEffectiveExpiry(a, b, "earliest"));
  const latest = [...jobs].sort((a, b) => dates.compareJobsByEffectiveExpiry(a, b, "latest"));
  assert.deepEqual(earliest.map((job) => job.id), ["a", "b", "c"]);
  assert.deepEqual(latest.map((job) => job.id), ["b", "a", "c"]);
});

test("deadline eligibility changes at Kolkata midnight", () => {
  const justBeforeMidnight = new Date("2026-04-10T18:29:59.999Z");
  const atMidnight = new Date("2026-04-10T18:30:00.000Z");

  assert.equal(dates.todayKolkata(justBeforeMidnight), "2026-04-10");
  assert.equal(dates.isDeadlinePassed("2026-04-10", justBeforeMidnight), false);
  assert.equal(dates.todayKolkata(atMidnight), "2026-04-11");
  assert.equal(dates.isDeadlinePassed("2026-04-10", atMidnight), true);
});

test("public form eligibility rejects expired deadline or expiry and honors earlier deadline", () => {
  const now = new Date("2026-02-10T12:00:00.000Z");
  const base = { verification_status: "verified", deadline: null, expires_at: null };

  assert.equal(dates.isJobPublishEligible({ ...base, deadline: "2026-02-10" }, now), true);
  assert.equal(dates.isJobPublishEligible({ ...base, deadline: "2026-02-09" }, now), false);
  assert.equal(dates.isJobPublishEligible({ ...base, expires_at: "2026-02-10T11:00:00.000Z" }, now), false);
  assert.equal(dates.isJobPublishEligible({ ...base, deadline: "2026-02-09", expires_at: "2026-02-12T00:00:00Z" }, now), false);
  assert.equal(dates.isJobPublishEligible({ ...base, verification_status: "unverified" }, now), false);
});
