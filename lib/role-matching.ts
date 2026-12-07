import { isUuid } from "@/lib/role-families";

export const ROLE_FAMILIES = [
  {
    id: "frontend",
    heading: "Frontend Developer Jobs",
    phrases: [
      "frontend developer",
      "front end developer",
      "frontend engineer",
      "front end engineer",
      "react developer",
      "react engineer",
      "react frontend engineer",
      "react front end engineer",
      "ui developer",
      "web developer",
    ],
  },
  {
    id: "data-analyst",
    heading: "Data Analyst Jobs",
    phrases: ["data analyst", "business analyst"],
  },
  {
    id: "python-backend",
    heading: "Python Backend Developer Jobs",
    phrases: ["python developer", "python engineer", "python backend developer", "python backend engineer"],
  },
  {
    id: "java-backend",
    heading: "Java Backend Developer Jobs",
    phrases: ["java developer", "java engineer", "java backend developer", "java backend engineer"],
  },
  {
    id: "ui-ux",
    heading: "UI/UX Designer Jobs",
    phrases: ["ui ux designer", "ui designer", "ux designer", "product designer"],
  },
  {
    id: "software-testing",
    heading: "Software Testing Jobs",
    phrases: ["qa engineer", "quality assurance engineer", "software testing", "test engineer"],
  },
] as const;

export type RoleFamily = (typeof ROLE_FAMILIES)[number];
export type RoleFamilyId = RoleFamily["id"];

export function normalizeJobTitle(title: string): string {
  return title
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function getRoleFamily(roleId: string | null | undefined): RoleFamily | null {
  return ROLE_FAMILIES.find((family) => family.id === roleId) ?? null;
}

/** Accept legacy title-matching slugs and canonical registry UUIDs from the homepage URL. */
export function parseRoleFamilyFilter(value: string | null | undefined): string | null {
  if (!value) return null;
  if (getRoleFamily(value)) return value;
  return isUuid(value) ? value : null;
}

export function matchRoleFamily(title: string): RoleFamily | null {
  const normalizedTitle = ` ${normalizeJobTitle(title)} `;
  return ROLE_FAMILIES.find((family) =>
    family.phrases.some((phrase) => normalizedTitle.includes(` ${phrase} `)),
  ) ?? null;
}

function escapeRegexPhrase(phrase: string): string {
  return normalizeJobTitle(phrase)
    .split(" ")
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("[[:space:][:punct:]]+");
}

export function roleFamilyTitleRegex(family: RoleFamily): string {
  const alternatives = family.phrases.map(escapeRegexPhrase).join("|");
  return `(^|[^[:alnum:]])(${alternatives})([^[:alnum:]]|$)`;
}
