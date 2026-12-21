export type PublicListing = {
  id: string;
  roleFamilyId?: string | null;
  slug: string;
  company: string;
  initial: string;
  location: string;
  city: "bengaluru" | "hyderabad" | "pune" | "chennai" | "remote" | "other";
  employmentType: "Full-Time" | "Part-Time" | "Internship" | "Contract" | "Graduate Trainee" | "Off-Campus Drive";
  category: "it-software" | "internships" | "drives" | "remote";
  batch: string[];
  title: string;
  eligibility: string;
  experienceRequired?: string | null;
  targetBatches?: number[] | null;
  activeBacklogsAllowed?: boolean | null;
  academicCutoff?: string | null;
  educationCutoff?: string;
  backlogsAllowed?: string;
  compensationLabel: string;
  compensationValue: string;
  compensationDetails?: string;
  datePosted?: string | null;
  deadline?: string;
  source?: string;
  listedDate?: string;
  badge?: string;
  tags: string[];
  skills: string[];
  roleDescription?: string;
  keyResponsibilities?: string;
  additionalQualifications?: string | null;
  responsibilities?: string[];
  selectionProcess?: string[];
  officialApplicationUrl: string | null;
  isOpen: boolean;
  isVerified: boolean;
  isIllustrative: boolean;
  highlighted?: boolean;
};

const EMPLOYMENT_TYPE_URL_LABELS = {
  full_time: "Full-Time",
  part_time: "Part-Time",
  internship: "Internship",
  contract: "Contract",
  graduate_trainee: "Graduate Trainee",
} as const satisfies Record<string, PublicListing["employmentType"]>;

export function parseEmploymentTypeUrl(value: string | null | undefined): "all" | PublicListing["employmentType"] {
  if (!value || !Object.hasOwn(EMPLOYMENT_TYPE_URL_LABELS, value)) return "all";
  return EMPLOYMENT_TYPE_URL_LABELS[value as keyof typeof EMPLOYMENT_TYPE_URL_LABELS];
}

export function syncEmploymentTypeSearchParam(
  params: URLSearchParams,
  employmentType: "all" | PublicListing["employmentType"],
): void {
  const entry = Object.entries(EMPLOYMENT_TYPE_URL_LABELS)
    .find(([, label]) => label === employmentType);

  if (entry) params.set("employment_type", entry[0]);
  else params.delete("employment_type");
}

export const PUBLIC_JOBS_PAGE_SIZE = 12;

/** Live public listings are loaded from Supabase; never substitute invented vacancies. */
export const QUICK_FILTERS = [
  "All Roles",
  "IT & Software",
  "Graduate Internships",
  "Remote Entry",
] as const;

export const PUBLIC_CATEGORIES = [
  {
    id: "it-software",
    title: "IT & Software",
    description: "SDE, Web, Cloud & QA roles across established enterprises.",
    icon: "code" as const,
  },
  {
    id: "internships",
    title: "Graduate Internships",
    description: "Explore internship opportunities for students and recent graduates.",
    icon: "briefcase" as const,
  },
  {
    id: "data-analyst",
    title: "Data Analyst Roles",
    description: "Explore Data Analyst and Business Analyst opportunities.",
    icon: "code" as const,
  },
  {
    id: "remote",
    title: "Remote Tech Roles",
    description: "Distributed positions open for graduates across India.",
    icon: "home" as const,
  },
] as const;

