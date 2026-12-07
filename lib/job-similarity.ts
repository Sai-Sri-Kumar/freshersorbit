import { matchRoleFamily, normalizeJobTitle } from "@/lib/role-matching";

export const SIMILARITY_WEIGHTS = {
  title: 0.45,
  role: 0.35,
  skills: 0.2,
} as const;

export const MIN_RECOMMENDATION_SCORE = 40;

/**
 * Related roles receive only a small partial score: UI implementation and
 * interface design overlap, as do language-specific backend engineering roles.
 * Keep this map explicit so unrelated/unknown families never match by default.
 */
export const RELATED_ROLE_FAMILY_SCORES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  frontend: { "ui-ux": 0.15 },
  "ui-ux": { frontend: 0.15 },
  "python-backend": { "java-backend": 0.25 },
  "java-backend": { "python-backend": 0.25 },
};

const GENERIC_TITLE_TOKENS = new Set([
  "a", "an", "and", "at", "for", "in", "of", "the", "to", "with",
  "developer", "developers", "dev", "engineer", "engineers", "engineering",
  "junior", "jr", "senior", "sr", "associate", "assistant", "trainee",
  "intern", "internship", "graduate", "fresher", "entry", "level", "lead",
  "principal", "staff", "job", "jobs", "role", "position", "opportunity",
]);

const SKILL_ALIASES: Readonly<Record<string, string>> = {
  js: "javascript",
  javascript: "javascript",
  ts: "typescript",
  typescript: "typescript",
  reactjs: "react",
  "react js": "react",
  "react javascript": "react",
  nodejs: "nodejs",
  "node js": "nodejs",
  "node js runtime": "nodejs",
  nextjs: "nextjs",
  "next js": "nextjs",
  postgres: "postgresql",
  postgresql: "postgresql",
  "amazon web services": "aws",
  aws: "aws",
};

function canonicalizeTitle(title: string): string {
  return normalizeJobTitle(title)
    .replace(/\bfront end\b/g, "frontend")
    .replace(/\breact js\b/g, "react")
    .replace(/\breactjs\b/g, "react")
    .replace(/\bnode js\b/g, "nodejs")
    .replace(/\bnext js\b/g, "nextjs")
    .replace(/\bsde\b/g, "software developer")
    .replace(/\bsoftware development engineer\b/g, "software developer");
}

function titleTokens(title: string): string[] {
  return canonicalizeTitle(title)
    .split(" ")
    .filter((token) => token && !GENERIC_TITLE_TOKENS.has(token));
}

function jaccard<T>(left: Set<T>, right: Set<T>): number {
  if (!left.size || !right.size) return 0;
  let intersection = 0;
  for (const item of left) if (right.has(item)) intersection += 1;
  return intersection / (left.size + right.size - intersection);
}

function adjacentPhrases(tokens: string[]): Set<string> {
  const phrases = new Set<string>();
  for (let index = 0; index < tokens.length - 1; index += 1) {
    phrases.add(`${tokens[index]} ${tokens[index + 1]}`);
  }
  return phrases;
}

/** Combines meaningful-token Jaccard overlap with ordered adjacent-phrase overlap. */
export function titleSimilarity(sourceTitle: string, candidateTitle: string): number {
  const sourceTokens = titleTokens(sourceTitle);
  const candidateTokens = titleTokens(candidateTitle);
  if (!sourceTokens.length || !candidateTokens.length) return 0;

  const tokenScore = jaccard(new Set(sourceTokens), new Set(candidateTokens));
  const sourcePhrases = adjacentPhrases(sourceTokens);
  const candidatePhrases = adjacentPhrases(candidateTokens);
  if (!sourcePhrases.size || !candidatePhrases.size) return tokenScore;

  return tokenScore * 0.8 + jaccard(sourcePhrases, candidatePhrases) * 0.2;
}

export function normalizeRecordedSkill(skill: string): string {
  const normalized = normalizeJobTitle(skill);
  return SKILL_ALIASES[normalized] ?? normalized;
}

export function recordedSkillSimilarity(
  sourceSkills: readonly string[] | null | undefined,
  candidateSkills: readonly string[] | null | undefined,
): number | null {
  if (!sourceSkills?.length || !candidateSkills?.length) return null;
  const source = new Set(sourceSkills.map(normalizeRecordedSkill).filter(Boolean));
  const candidate = new Set(candidateSkills.map(normalizeRecordedSkill).filter(Boolean));
  if (!source.size || !candidate.size) return null;
  return jaccard(source, candidate);
}

export function roleSimilarity(
  sourceTitle: string,
  candidateTitle: string,
  sourceRoleFamilyId?: string | null,
  candidateRoleFamilyId?: string | null,
): number {
  if (sourceRoleFamilyId) return candidateRoleFamilyId === sourceRoleFamilyId ? 1 : 0;
  const sourceFamily = matchRoleFamily(sourceTitle);
  const candidateFamily = matchRoleFamily(candidateTitle);
  if (!sourceFamily || !candidateFamily) return 0;
  if (sourceFamily.id === candidateFamily.id) return 1;
  return RELATED_ROLE_FAMILY_SCORES[sourceFamily.id]?.[candidateFamily.id] ?? 0;
}

export type SimilarityScore = {
  score: number;
  titleScore: number;
  roleScore: number;
  skillScore: number | null;
};

export function scoreJobSimilarity(
  source: { title: string; skills?: readonly string[] | null; role_family_id?: string | null },
  candidate: { title: string; skills?: readonly string[] | null; role_family_id?: string | null },
): SimilarityScore {
  const titleScore = titleSimilarity(source.title, candidate.title);
  const roleScore = roleSimilarity(source.title, candidate.title, source.role_family_id, candidate.role_family_id);
  const skillScore = recordedSkillSimilarity(source.skills, candidate.skills);
  const availableWeight = skillScore === null
    ? SIMILARITY_WEIGHTS.title + SIMILARITY_WEIGHTS.role
    : 1;
  const weighted = titleScore * SIMILARITY_WEIGHTS.title
    + roleScore * SIMILARITY_WEIGHTS.role
    + (skillScore === null ? 0 : skillScore * SIMILARITY_WEIGHTS.skills);

  return {
    score: (weighted / availableWeight) * 100,
    titleScore,
    roleScore,
    skillScore,
  };
}

export type SimilarityCandidate = {
  id: string;
  title: string;
  role_family_id?: string | null;
  skills: readonly string[] | null;
  created_at: string;
  deadline: string | null;
  salary_disclosed: boolean;
  salary_min: number | null;
};

export type SimilaritySort = "relevance" | "newest" | "deadline" | "ctc";

function compareId(left: SimilarityCandidate, right: SimilarityCandidate): number {
  return left.id.localeCompare(right.id);
}

function compareCreatedAt(left: SimilarityCandidate, right: SimilarityCandidate): number {
  return right.created_at.localeCompare(left.created_at);
}

function compareDeadline(left: SimilarityCandidate, right: SimilarityCandidate): number {
  if (left.deadline === null && right.deadline !== null) return -1;
  if (left.deadline !== null && right.deadline === null) return 1;
  return (left.deadline ?? "").localeCompare(right.deadline ?? "");
}

function compareSalary(left: SimilarityCandidate, right: SimilarityCandidate): number {
  if (left.salary_disclosed !== right.salary_disclosed) return left.salary_disclosed ? -1 : 1;
  return (right.salary_min ?? Number.NEGATIVE_INFINITY) - (left.salary_min ?? Number.NEGATIVE_INFINITY);
}

/** Filter, deduplicate, threshold and deterministically sort a complete candidate set. */
export function rankSimilarCandidates<T extends SimilarityCandidate>(
  source: { id: string; title: string; skills?: readonly string[] | null; role_family_id?: string | null },
  candidates: readonly T[],
  sortBy: SimilaritySort = "relevance",
  minimumScore = MIN_RECOMMENDATION_SCORE,
): Array<T & { similarityScore: number }> {
  const uniqueCandidates = new Map<string, T>();
  for (const candidate of candidates) {
    if (candidate.id !== source.id && !uniqueCandidates.has(candidate.id)) {
      uniqueCandidates.set(candidate.id, candidate);
    }
  }

  const ranked = [...uniqueCandidates.values()]
    .map((candidate) => ({
      candidate,
      similarityScore: scoreJobSimilarity(source, candidate).score,
    }))
    .filter((entry) => entry.similarityScore >= minimumScore);

  ranked.sort((left, right) => {
    const scoreOrder = right.similarityScore - left.similarityScore;
    if (sortBy === "relevance" && scoreOrder !== 0) return scoreOrder;
    if (sortBy === "deadline") {
      const deadlineOrder = compareDeadline(left.candidate, right.candidate);
      if (deadlineOrder !== 0) return deadlineOrder;
    } else if (sortBy === "ctc") {
      const salaryOrder = compareSalary(left.candidate, right.candidate);
      if (salaryOrder !== 0) return salaryOrder;
    } else {
      const createdAtOrder = compareCreatedAt(left.candidate, right.candidate);
      if (createdAtOrder !== 0) return createdAtOrder;
    }
    if (scoreOrder !== 0) return scoreOrder;
    return compareId(left.candidate, right.candidate);
  });

  return ranked.map(({ candidate, similarityScore }) => ({ ...candidate, similarityScore }));
}
