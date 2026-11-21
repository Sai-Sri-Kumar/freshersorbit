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
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => {
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    return require(id);
  };
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

const dateHelpers = loadTypeScriptModule("lib/helpers/date.ts");
const jsonLd = loadTypeScriptModule("lib/job-posting-jsonld.ts", {
  "@/lib/helpers/date": dateHelpers,
});

const jobFixture = (overrides = {}) => ({
  id: "job-1",
  slug: "example-company-software-engineer",
  title: "Software Engineer",
  company: "Example Company",
  location: "Bengaluru, Karnataka, India",
  employmentType: "Full-Time",
  eligibility: "B.E. or B.Tech",
  skills: ["TypeScript", "React"],
  roleDescription: "Build software for customers.",
  keyResponsibilities: "Develop features\nReview code",
  officialApplicationUrl: "https://example.com/careers/123",
  deadline: "2026-12-15",
  datePosted: "2026-11-01",
  created_at: "2026-11-16T00:00:00.000Z",
  updated_at: "2026-11-16T00:00:00.000Z",
  published_at: "2026-11-16T00:00:00.000Z",
  ...overrides,
});

test("valid original datePosted generates JSON-LD with unchanged posting properties", () => {
  const result = jsonLd.buildJobPostingJsonLd(jobFixture());

  assert.equal(result.datePosted, "2026-11-01");
  assert.equal(result["@type"], "JobPosting");
  assert.equal(result.title, "Software Engineer");
  assert.equal(result.hiringOrganization.name, "Example Company");
  assert.equal(result.employmentType, "FULL_TIME");
  assert.equal(result.validThrough, "2026-12-15");
  assert.equal(result.jobLocation.address.addressLocality, "Bengaluru");
  assert.equal(result.url, "https://www.freshersorbit.com/jobs/example-company-software-engineer");
  assert.match(result.description, /Build software for customers/);
  assert.equal(result.baseSalary, undefined);
});

test("Additional Qualifications are included as escaped, separate paragraphs", () => {
  const result = jsonLd.buildJobPostingJsonLd(jobFixture({
    additionalQualifications: "Build a portfolio <project> & explain it.\n\nContribute to open source.",
  }));

  assert.match(result.description, /<p><strong>Additional Qualifications<\/strong><\/p>/);
  assert.match(result.description, /<p>Build a portfolio &lt;project&gt; &amp; explain it\.<\/p>/);
  assert.match(result.description, /<p>Contribute to open source\.<\/p>/);
  assert.ok(result.description.indexOf("Additional Qualifications") > result.description.indexOf("Key Responsibilities"));
});

test("null, undefined, empty, and whitespace-only Additional Qualifications are omitted", () => {
  for (const additionalQualifications of [null, undefined, "", "   \n  \n  "]) {
    const result = jsonLd.buildJobPostingJsonLd(jobFixture({ additionalQualifications }));
    assert.ok(result);
    assert.doesNotMatch(result.description, /Additional Qualifications/);
  }
});

test("Additional Qualifications alone do not bypass meaningful description requirements", () => {
  const result = jsonLd.buildJobPostingJsonLd(jobFixture({
    roleDescription: "",
    keyResponsibilities: "",
    additionalQualifications: "Project experience required.",
  }));

  assert.equal(result, null);
});

test("missing original datePosted omits JSON-LD without using record timestamps", () => {
  const result = jsonLd.buildJobPostingJsonLd(jobFixture({ datePosted: null }));
  assert.equal(result, null);
});

test("invalid original datePosted omits JSON-LD", () => {
  const result = jsonLd.buildJobPostingJsonLd(jobFixture({ datePosted: "2026-02-30" }));
  assert.equal(result, null);
});

test("job detail remains available when only JSON-LD requirements are unmet", () => {
  const pageSource = readFileSync(resolve(process.cwd(), "app/jobs/[slug]/page.tsx"), "utf8");
  assert.match(pageSource, /if \(!job\) notFound\(\);/);
  assert.match(pageSource, /const jobPosting = buildJobPostingJsonLd\(job\);/);
  assert.match(pageSource, /\{jobPosting \? \(/);
});
