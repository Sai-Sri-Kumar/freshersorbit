import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = process.cwd();
const require = createRequire(import.meta.url);
const ts = require("typescript");
const formSource = readFileSync(resolve(root, "components/admin-job-form.tsx"), "utf8");

function loadTypeScriptModule(relativePath, dependencies = {}) {
  const source = readFileSync(resolve(root, relativePath), "utf8");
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

function loadTsxComponent(relativePath, dependencies = {}) {
  const source = readFileSync(resolve(root, relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

let mockJobRow;
let capturedSelection;
const mockQuery = {
  select(selection) { capturedSelection = selection; return this; },
  eq() { return this; },
  or() { return this; },
  maybeSingle: async () => ({ data: mockJobRow, error: null }),
};
const mockSupabase = { from: () => mockQuery };
const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
const supabaseClient = loadTypeScriptModule("lib/supabase/client.ts", {
  "@supabase/supabase-js": { createClient: () => mockSupabase },
  "@supabase/ssr": { createBrowserClient: () => mockSupabase },
  "@/lib/public-listings": { PUBLIC_JOBS_PAGE_SIZE: 12 },
  "@/lib/helpers/date": {
    formatKolkataDateTime: () => "reviewed",
    todayKolkata: () => "2026-11-16",
  },
  "@/lib/role-matching": {
    getRoleFamily: () => null,
    ROLE_FAMILIES: [],
    roleFamilyTitleRegex: () => "",
  },
  "@/lib/role-families": { isUuid: () => false },
});
if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;

test("admin form loads, validates and saves additional qualifications for create and edit", () => {
  assert.match(formSource, /additional_qualifications: initialJob\.additional_qualifications \|\| ""/);
  assert.match(formSource, /value=\{formData\.additional_qualifications\}/);
  assert.match(formSource, /additional_qualifications: dataToSave\.additional_qualifications\.trim\(\)\.length > 0/);
  assert.match(formSource, /\.insert\(payload\)/);
  assert.match(formSource, /\.update\(\{/);
});

test("Admin Add/Edit and bulk submission share the publication expiry lifecycle", () => {
  assert.match(formSource, /const publicationUpdate = getPublicationLifecycleUpdate\(/);
  assert.match(formSource, /deadline: initialJob\?\.deadline \?\? null/);
  assert.match(formSource, /\.insert\(payload\)/);
  assert.match(formSource, /\.update\(\{\s*\.\.\.payload/);
  assert.match(formSource, /\(job\) => handleSubmit\(job, \{ bulk: true \}\)/);
});

test("public detail mapping passes through additional qualifications and supports null", async () => {
  mockJobRow = {
    id: "job-1",
    slug: "example-role",
    title: "Example Role",
    company_name: "Example Company",
    role_description: "Role details",
    key_responsibilities: "Responsibilities",
    additional_qualifications: "Portfolio project required\n\nOpen-source work valued",
    location: "Bengaluru, India",
    employment_type: "full_time",
    eligibility: "B.E./B.Tech and Python project experience",
    skills: ["Python"],
    deadline: null,
    source_url: null,
    application_url: "https://example.com/apply",
    publication_status: "published",
    verification_status: "verified",
    created_at: "2026-11-16T00:00:00.000Z",
    salary_min: null,
    salary_max: null,
    salary_currency: "INR",
    salary_disclosed: false,
    date_posted: null,
  };
  const mapped = await supabaseClient.fetchPublicJobBySlug("example-role");
  assert.ok(capturedSelection.includes("additional_qualifications"));
  assert.equal(mapped.additionalQualifications, mockJobRow.additional_qualifications);
  assert.equal(mapped.eligibility, mockJobRow.eligibility);

  mockJobRow = { ...mockJobRow, eligibility: "B.E./B.Tech", additional_qualifications: null };
  const olderMapped = await supabaseClient.fetchPublicJobBySlug("older-role");
  assert.equal(olderMapped.additionalQualifications, null);
  assert.equal(olderMapped.eligibility, "B.E./B.Tech");
});

test("detail page displays Additional Qualifications only when content exists", async () => {
  let currentJob = {
    id: "job-1",
    slug: "example-role",
    title: "QA Engineer",
    company: "Example Employer",
    initial: "E",
    location: "Hyderabad",
    employmentType: "Full-Time",
    compensationValue: "Not disclosed",
    compensationLabel: "Salary",
    skills: [],
    roleDescription: "",
    keyResponsibilities: "",
    additionalQualifications: "Programming knowledge\nProject experience",
    eligibility: "B.E. / B.Tech",
    batch: [],
    educationCutoff: undefined,
    backlogsAllowed: undefined,
    deadline: undefined,
    source: "Employer website",
    officialApplicationUrl: null,
    isOpen: false,
    isIllustrative: false,
    highlighted: false,
    selectionProcess: [],
    responsibilities: [],
    isVerified: true,
  };
  const EmptyComponent = () => null;
  const { default: JobDetailPage } = loadTsxComponent("app/jobs/[slug]/page.tsx", {
    react: { ...React, cache: (callback) => callback },
    "next/link": {
      __esModule: true,
      default: ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children),
    },
    "next/navigation": { notFound: () => { throw new Error("not found"); } },
    "@/lib/supabase/client": { fetchPublicJobBySlug: async () => currentJob },
    "@/components/site-header": { SiteHeader: EmptyComponent },
    "@/components/site-footer": { SiteFooter: EmptyComponent },
    "@/components/job-social-card": { JobSocialCard: EmptyComponent },
    "@/components/similar-jobs": { SimilarJobs: EmptyComponent, SimilarJobsLoading: EmptyComponent },
    "@/components/share-job-button": { ShareJobButton: EmptyComponent },
    "@/lib/helpers/date": { formatKolkataDate: () => "Not disclosed" },
    "@/lib/job-posting-jsonld": { buildJobPostingJsonLd: () => null, serializeJobPostingJsonLd: () => "" },
    "@/lib/supabase/public-role-family": { fetchPublicRoleFamilyContext: async () => null },
  });

  async function renderJob() {
    const element = await JobDetailPage({ params: Promise.resolve({ slug: currentJob.slug }) });
    return renderToStaticMarkup(element);
  }

  const populatedMarkup = await renderJob();
  assert.match(populatedMarkup, /Additional Qualifications/);
  assert.match(populatedMarkup, /Programming knowledge/);
  assert.match(populatedMarkup, /Project experience/);

  for (const value of [null, "", " \n\n  "]) {
    currentJob = { ...currentJob, additionalQualifications: value };
    const emptyMarkup = await renderJob();
    assert.doesNotMatch(emptyMarkup, /Additional Qualifications/);
  }
});
