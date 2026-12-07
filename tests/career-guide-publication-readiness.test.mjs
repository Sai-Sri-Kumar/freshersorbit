import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const fixtureSet = JSON.parse(readFileSync(resolve(process.cwd(), "tests/fixtures/career-guide-publication-readiness.json"), "utf8"));
const migrationPath = "supabase/migrations/202611290001_career_guide_role_overview_skill_groups.sql";
const migration = readFileSync(resolve(process.cwd(), migrationPath), "utf8");
const practicalWorkMigrationPath = "supabase/migrations/202612070001_career_guide_practical_work_project_alternative.sql";
const practicalWorkMigration = readFileSync(resolve(process.cwd(), practicalWorkMigrationPath), "utf8");

const validatorSource = readFileSync(resolve(process.cwd(), "lib/career-guides.ts"), "utf8");
const { outputText } = ts.transpileModule(validatorSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const validatorModule = { exports: {} };
new Function("module", "exports", "require", outputText)(validatorModule, validatorModule.exports, require);
const { validateCareerGuide } = validatorModule.exports;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function pathParts(path) {
  return path.split(".").map((part) => /^\d+$/.test(part) ? Number(part) : part);
}

function setPath(target, path, value) {
  const parts = pathParts(path);
  const key = parts.pop();
  let parent = target;
  for (const part of parts) parent = parent[part];
  parent[key] = value;
}

function deletePath(target, path) {
  const parts = pathParts(path);
  const key = parts.pop();
  let parent = target;
  for (const part of parts) parent = parent[part];
  if (Array.isArray(parent) && typeof key === "number") parent.splice(key, 1);
  else delete parent[key];
}

function buildFixtures() {
  return fixtureSet.cases.map((fixture) => {
    const guide = clone(fixtureSet.base);
    for (const path of fixture.delete ?? []) deletePath(guide, path);
    for (const [path, value] of Object.entries(fixture.set ?? {})) setPath(guide, path, value);
    return { name: fixture.name, expected: fixture.expected, guide };
  });
}

const fixtures = buildFixtures();
const sqlOnlyRegressionCases = [
  {
    name: "one valid practical project plus two valid practical work items is accepted",
    expected: true,
    guide: (() => {
      const guide = clone(fixtureSet.base);
      guide.content.practical_projects = [{ title: "One project", description: "A valid project." }];
      guide.content.practical_work = {
        title: "Practical Work",
        items: [
          { title: "Work one", description: "First valid work item." },
          { title: "Work two", description: "Second valid work item." },
        ],
      };
      return guide;
    })(),
  },
];

test("shared publication fixtures agree with TypeScript public-readiness semantics", () => {
  for (const fixture of fixtures) {
    const result = validateCareerGuide(fixture.guide);
    const isPublicReady = fixture.guide.publication_status === "published" && result.isValid;
    assert.equal(isPublicReady, fixture.expected, fixture.name);
  }
});

test("SQL validator and public view declare immutable, invoker-secured parity behavior", () => {
  assert.match(migration, /FUNCTION public\.career_guide_is_publication_ready\(p_guide jsonb\)[\s\S]*?IMMUTABLE/i);
  assert.match(migration, /VIEW public\.career_guides_public\s+WITH \(security_invoker = true\)/i);
  assert.doesNotMatch(migration, /SECURITY\s+DEFINER/i);
  assert.match(migration, /career_guide_is_publication_ready\(pg_catalog\.to_jsonb\(guide\)\)/i);
  assert.match(migration, /guide\.publication_status = 'published'[\s\S]*?guide\.published_at IS NOT NULL/i);
  assert.match(migration, /RAISE EXCEPTION[\s\S]*?published records that fail validation/i);
  assert.match(migration, /ADD CONSTRAINT career_guides_publication_readiness[\s\S]*?career_guide_is_publication_ready\(pg_catalog\.to_jsonb\(career_guides\)\)/i);
  assert.match(migration, /GRANT SELECT ON TABLE public\.career_guides_public TO anon, authenticated/i);
  assert.match(migration, /v_required_top_level_keys CONSTANT text\[\] := ARRAY\[[\s\S]*?'role_family_id'/i);
  assert.match(migration, /jsonb_typeof\(p_guide -> 'role_family_id'\) IS DISTINCT FROM 'null'[\s\S]*?jsonb_typeof\(p_guide -> 'role_family_id'\) IS DISTINCT FROM 'string'[\s\S]*?p_guide ->> 'role_family_id'[\s\S]*?\[0-9a-f\]\{8\}/i);
  assert.match(migration, /career_guide_json_has_only_keys\(v_role_overview, ARRAY\['introduction', 'subsections'\]\)/i);
  assert.match(migration, /career_guide_json_has_only_keys\(v_item, ARRAY\['title', 'description'\]\)/i);
  assert.match(migration, /career_guide_json_has_only_keys\(v_group, ARRAY\['category', 'skills'\]\)/i);
  assert.match(migration, /career_guide_json_string_array_valid\(v_group -> 'skills', false, 1\)/i);
  assert.match(migration, /career_guide_json_string_array_valid\(v_content -> 'core_concepts', false, 3\)/i);
  assert.match(migration, /career_guide_json_string_array_valid\(v_content -> 'interview_preparation', false, 3\)/i);
  assert.match(migration, /career_guide_json_string_array_valid\(v_content -> 'resume_preparation', false, 3\)/i);
  assert.match(migration, /v_count < 2/);
  assert.match(migration, /v_count < 5/);
  assert.match(migration, /v_count < 3/);
  assert.match(migration, /string_agg\([\s\S]*?guide\.id[\s\S]*?guide\.title[\s\S]*?guide\.slug/i);
  assert.match(practicalWorkMigration, /FUNCTION public\.career_guide_is_publication_ready\(p_guide jsonb\)[\s\S]*?RETURNS boolean/i);
  assert.match(practicalWorkMigration, /'practical_projects', 'practical_projects_tip', 'practical_work'/i);
  assert.match(practicalWorkMigration, /IF v_content \? 'practical_work' THEN[\s\S]*?jsonb_typeof\(v_content -> 'practical_work'\) IS DISTINCT FROM 'object'/i);
  assert.match(practicalWorkMigration, /career_guide_json_has_only_keys\(v_nested, ARRAY\['title', 'description', 'items'\]\)/i);
  assert.match(practicalWorkMigration, /career_guide_json_has_only_keys\(v_item, ARRAY\['title', 'description', 'skills'\]\)[\s\S]*?career_guide_json_string_array_valid\(v_item -> 'skills', true, 0\)[\s\S]*?v_count < 2/i);
  assert.match(practicalWorkMigration, /IF v_content \? 'practical_projects' THEN[\s\S]*?v_projects_valid := v_count >= 2;/i);
  assert.doesNotMatch(practicalWorkMigration.slice(
    practicalWorkMigration.indexOf("IF v_content ? 'practical_projects' THEN"),
    practicalWorkMigration.indexOf("IF v_content ? 'practical_work' THEN"),
  ), /IF v_count < 2 THEN\s+RETURN false;/i);
  assert.match(practicalWorkMigration, /IF v_content \? 'practical_work' THEN[\s\S]*?v_work_valid := true/i);
  assert.match(practicalWorkMigration, /IF NOT v_projects_valid AND NOT v_work_valid THEN/i);
});

test("a supplied short Practical Projects list can use valid Practical Work as the publication alternative", () => {
  const projectBlockStart = practicalWorkMigration.indexOf("IF v_content ? 'practical_projects' THEN");
  const practicalWorkBlockStart = practicalWorkMigration.indexOf("IF v_content ? 'practical_work' THEN", projectBlockStart);
  assert.ok(projectBlockStart >= 0 && practicalWorkBlockStart > projectBlockStart);
  const projectsBlock = practicalWorkMigration.slice(projectBlockStart, practicalWorkBlockStart);
  assert.match(projectsBlock, /v_projects_valid := v_count >= 2;/i);
  assert.doesNotMatch(projectsBlock, /IF v_count < 2 THEN\s+RETURN false;/i);

  const regression = sqlOnlyRegressionCases[0];
  assert.equal(regression.expected, true);
  assert.equal(validateCareerGuide(regression.guide).isValid, true);
  assert.equal(regression.guide.content.practical_projects.length, 1);
  assert.equal(regression.guide.content.practical_work.items.length, 2);
});

const localHost = process.env.CAREER_GUIDE_LOCAL_PGHOST;
const localDatabase = process.env.CAREER_GUIDE_LOCAL_PGDATABASE;
const localUser = process.env.CAREER_GUIDE_LOCAL_PGUSER;
const loopbackHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const psqlProbe = spawnSync("psql", ["--version"], { encoding: "utf8", windowsHide: true });
const postgresParityAvailable = Boolean(
  localHost
  && loopbackHosts.has(localHost.toLowerCase())
  && localDatabase
  && localUser
  && !psqlProbe.error
  && psqlProbe.status === 0,
);

test("PostgreSQL publication function matches every shared fixture (loopback test database only)", {
  skip: !postgresParityAvailable && "Requires psql and CAREER_GUIDE_LOCAL_PGHOST/PGDATABASE/PGUSER for a loopback database with the migration applied.",
}, () => {
  const sqlLiteral = (value) => `'${value.replaceAll("'", "''")}'`;
  const parityCases = [...fixtures, ...sqlOnlyRegressionCases];
  const values = parityCases.map(({ name, guide }) => `(${sqlLiteral(name)}, ${sqlLiteral(JSON.stringify(guide))}::jsonb)`).join(",\n");
  const sql = [
    "BEGIN TRANSACTION READ ONLY;",
    `SELECT fixture.name || E'\\t' || public.career_guide_is_publication_ready(fixture.payload)::text FROM (VALUES ${values}) AS fixture(name, payload) ORDER BY fixture.name;`,
    "COMMIT;",
  ].join("\n");
  const env = {
    ...process.env,
    PGHOST: localHost,
    PGDATABASE: localDatabase,
    PGUSER: localUser,
    PGPORT: process.env.CAREER_GUIDE_LOCAL_PGPORT || "5432",
  };
  if (process.env.CAREER_GUIDE_LOCAL_PGPASSWORD) env.PGPASSWORD = process.env.CAREER_GUIDE_LOCAL_PGPASSWORD;
  else delete env.PGPASSWORD;

  const result = spawnSync("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql], {
    encoding: "utf8",
    env,
    windowsHide: true,
  });
  assert.equal(result.status, 0, `PostgreSQL parity query failed: ${result.stderr || result.error?.message || "unknown error"}`);

  const actual = new Map(result.stdout.trim().split(/\r?\n/).map((line) => {
    const separator = line.lastIndexOf("\t");
    return [line.slice(0, separator), line.slice(separator + 1) === "true"];
  }));
  assert.equal(actual.size, parityCases.length);
  for (const fixture of parityCases) assert.equal(actual.get(fixture.name), fixture.expected, fixture.name);
});
