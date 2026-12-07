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
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

const roleMatching = loadTypeScriptModule("lib/role-matching.ts", {
  "@/lib/role-families": { isUuid: (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) },
});
const similarity = loadTypeScriptModule("lib/job-similarity.ts", {
  "@/lib/role-matching": roleMatching,
});

function candidate(id, title, overrides = {}) {
  return {
    id,
    title,
    skills: null,
    created_at: "2026-11-01T00:00:00.000Z",
    deadline: null,
    salary_disclosed: false,
    salary_min: null,
    ...overrides,
  };
}

test("title normalization handles casing, punctuation and front-end variants", () => {
  assert.equal(roleMatching.normalizeJobTitle("React Front-End Developer!"), "react front end developer");
  assert.equal(similarity.titleSimilarity("React Front-End Developer", "React Frontend Engineer"), 1);
});

test("title scoring supports exact and partial meaningful-token matches", () => {
  assert.equal(similarity.titleSimilarity("Python Backend Developer", "Python Backend Engineer"), 1);
  const partial = similarity.titleSimilarity("React Frontend Developer", "React Developer");
  assert.ok(partial > 0 && partial < 1);
});

test("generic-only title words do not create title similarity", () => {
  assert.equal(similarity.titleSimilarity("Junior Developer", "Senior Engineer"), 0);
  assert.equal(similarity.titleSimilarity("Engineer", "Engineer"), 0);
});

test("role similarity recognizes same, explicitly related and unknown families", () => {
  assert.equal(similarity.roleSimilarity("React Developer", "Frontend Engineer"), 1);
  assert.equal(similarity.roleSimilarity("Python Backend Developer", "Java Backend Engineer"), 0.25);
  assert.equal(similarity.roleSimilarity("Cloud Architect", "Platform Specialist"), 0);
  assert.equal(similarity.roleSimilarity("Data Analyst", "Cloud Architect"), 0);
});

test("canonical Role Family UUIDs override title classification only when the source is assigned", () => {
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const otherFamilyId = "11111111-2222-4333-8444-555555555555";
  assert.equal(similarity.roleSimilarity("QA Engineer", "Manual Tester", familyId, familyId), 1);
  assert.equal(similarity.roleSimilarity("QA Engineer", "QA Engineer", familyId, otherFamilyId), 0);
  assert.equal(similarity.roleSimilarity("QA Engineer", "QA Engineer", familyId, null), 0);
  assert.equal(similarity.roleSimilarity("QA Engineer", "Test Engineer"), 1);
});

test("recorded skills normalize aliases and use Jaccard overlap", () => {
  assert.equal(similarity.normalizeRecordedSkill("  JS "), "javascript");
  assert.equal(similarity.normalizeRecordedSkill("React.js"), "react");
  assert.equal(similarity.recordedSkillSimilarity(["JS", "React"], ["JavaScript", "react.js"]), 1);
  assert.equal(similarity.recordedSkillSimilarity(["JS", "React"], ["javascript", "Python"]), 1 / 3);
});

test("missing skill arrays omit the skill component", () => {
  assert.equal(similarity.recordedSkillSimilarity([], ["React"]), null);
  assert.equal(similarity.recordedSkillSimilarity(["React"], null), null);
  const withSkills = similarity.scoreJobSimilarity(
    { title: "React Developer", skills: ["React"] },
    { title: "React Engineer", skills: ["React"] },
  );
  const withoutSkills = similarity.scoreJobSimilarity(
    { title: "React Developer", skills: [] },
    { title: "React Engineer", skills: ["React"] },
  );
  assert.equal(withSkills.score, 100);
  assert.equal(withoutSkills.score, 100);
  assert.equal(withoutSkills.skillScore, null);
});

test("overall score uses configured weights and the provisional threshold is inclusive", () => {
  assert.deepEqual(similarity.SIMILARITY_WEIGHTS, { title: 0.45, role: 0.35, skills: 0.2 });
  assert.equal(similarity.MIN_RECOMMENDATION_SCORE, 40);
  const source = { id: "source", title: "Python Backend Developer", skills: ["Python"] };
  const related = candidate("related", "Java Backend Engineer", { skills: ["Python"] });
  const score = similarity.scoreJobSimilarity(source, related).score;
  assert.equal(score, 40.75);
  assert.equal(similarity.rankSimilarCandidates(source, [related]).length, 1);
  assert.equal(similarity.rankSimilarCandidates(source, [related], "relevance", 40.76).length, 0);
});

test("minimum threshold includes an exact 40-point score and excludes a lower score", () => {
  const source = { id: "source", title: "UI Developer", skills: ["React"] };
  const exact = candidate("exact", "React Developer", { skills: ["React", "JavaScript", "CSS", "HTML"] });
  const below = candidate("below", "React Developer", { skills: ["React", "JavaScript", "CSS", "HTML", "Node"] });
  assert.equal(similarity.scoreJobSimilarity(source, exact).score, 40);
  assert.equal(similarity.scoreJobSimilarity(source, below).score, 39);
  assert.equal(similarity.rankSimilarCandidates(source, [exact, below]).map(({ id }) => id).join(","), "exact");
});

test("unknown role families do not match solely through a full skill overlap", () => {
  const source = { id: "source", title: "Cloud Architect", skills: ["AWS", "Terraform"] };
  const unrelated = candidate("unrelated", "Platform Specialist", { skills: ["AWS", "Terraform"] });
  assert.equal(similarity.scoreJobSimilarity(source, unrelated).score, 20);
  assert.deepEqual(similarity.rankSimilarCandidates(source, [unrelated]), []);
});

test("ranking excludes the source, removes duplicate IDs and uses deterministic tie-breakers", () => {
  const source = { id: "source", title: "React Developer", skills: ["React"] };
  const newer = candidate("b", "React Engineer", { skills: ["React"], created_at: "2026-11-10T00:00:00Z" });
  const older = candidate("a", "React Frontend Engineer", { skills: ["React"], created_at: "2026-11-01T00:00:00Z" });
  const ranked = similarity.rankSimilarCandidates(source, [
    candidate("source", "React Developer", { skills: ["React"] }),
    older,
    newer,
    { ...newer, title: "Duplicate record with unrelated title" },
  ]);
  assert.deepEqual(ranked.map(({ id }) => id), ["b", "a"]);
});

test("default preview and Show More pages slice the same complete ranking", () => {
  const source = { id: "source", title: "Data Analyst", skills: ["SQL", "Excel"] };
  const candidates = Array.from({ length: 8 }, (_, index) => candidate(
    `job-${index}`,
    index % 2 ? "Business Analyst" : "Junior Data Analyst",
    { skills: ["SQL", "Excel"], created_at: `2026-11-${String(10 - index).padStart(2, "0")}T00:00:00Z` },
  ));
  const all = similarity.rankSimilarCandidates(source, candidates);
  const preview = all.slice(0, 3);
  const more = all.slice(3, 6);
  assert.equal(preview.length, 3);
  assert.deepEqual([...preview, ...more].map(({ id }) => id), all.slice(0, 6).map(({ id }) => id));
  assert.equal(new Set([...preview, ...more].map(({ id }) => id)).size, 6);
});

test("requested sorting is deterministic while relevance remains the default", () => {
  const source = { id: "source", title: "Python Developer", skills: ["Python"] };
  const candidates = [
    candidate("later", "Python Engineer", { skills: ["Python"], deadline: "2026-12-01", created_at: "2026-11-10T00:00:00Z" }),
    candidate("earlier", "Python Backend Developer", { skills: ["Python"], deadline: "2026-11-20", created_at: "2026-11-01T00:00:00Z" }),
  ];
  assert.equal(similarity.rankSimilarCandidates(source, candidates, "deadline")[0].id, "earlier");
  assert.equal(similarity.rankSimilarCandidates(source, candidates, "newest")[0].id, "later");
});

test("no candidates above threshold produces an empty recommendation list", () => {
  const source = { id: "source", title: "Cloud Architect", skills: [] };
  assert.deepEqual(similarity.rankSimilarCandidates(source, [candidate("job", "Data Analyst")]), []);
});
