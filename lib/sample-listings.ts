export type SampleListing = {
  id: string;
  company: string;
  initial: string;
  location: string;
  title: string;
  eligibility: string;
  compensationLabel: string;
  compensationValue: string;
  tags: string[];
  highlighted?: boolean;
};

/**
 * Layout-only placeholder cards. These are not live vacancies and must not
 * be presented with application actions or verified compensation claims.
 */
export const SAMPLE_LISTINGS: SampleListing[] = [
  {
    id: "sample-cloud-trainee",
    company: "Example IT Services Co.",
    initial: "E",
    location: "Bengaluru · Hybrid · Full-time",
    title: "Graduate Trainee Engineer — Cloud Systems",
    eligibility: "B.E / B.Tech (sample batch years)",
    compensationLabel: "Compensation field",
    compensationValue: "Placeholder only",
    tags: ["Cloud infrastructure", "AWS / Azure", "Layout sample"],
  },
  {
    id: "sample-associate-swe",
    company: "Example Product Studio",
    initial: "P",
    location: "Hyderabad · Hybrid",
    title: "Associate Software Engineer",
    eligibility: "B.Tech / MCA (sample batch)",
    compensationLabel: "Salary guidance",
    compensationValue: "Not a live figure",
    tags: ["Java", "SQL", "Layout sample"],
  },
  {
    id: "sample-frontend-intern",
    company: "Example Internship Host",
    initial: "I",
    location: "Chennai · On-site",
    title: "Front-End Developer Intern (sample duration)",
    eligibility: "Any graduate (sample years)",
    compensationLabel: "Stipend field",
    compensationValue: "Placeholder only",
    tags: ["JavaScript / React", "CSS", "Layout sample"],
  },
  {
    id: "sample-sde-drive",
    company: "Example Network Company",
    initial: "N",
    location: "Bengaluru / remote option",
    title: "Off-Campus SDE 1 Drive (sample card)",
    eligibility: "B.Tech / M.Tech (sample year)",
    compensationLabel: "Compensation field",
    compensationValue: "Placeholder only",
    tags: ["C++ / Java / Python", "Data structures", "Layout sample"],
    highlighted: true,
  },
];

export const SAMPLE_FILTERS = [
  "All roles",
  "IT & Software",
  "Internships",
  "2026 batch",
  "2027 batch",
  "Remote",
] as const;

export const SAMPLE_CATEGORIES = [
  {
    id: "it-software",
    title: "IT & Software",
    description: "SDE, web, cloud and QA pathways",
    icon: "code" as const,
  },
  {
    id: "internships",
    title: "Graduate internships",
    description: "Early stipend and conversion tracks",
    icon: "briefcase" as const,
  },
  {
    id: "drives",
    title: "Campus and off-campus drives",
    description: "National qualifier style hiring windows",
    icon: "megaphone" as const,
  },
  {
    id: "remote",
    title: "Remote entry",
    description: "Work-from-anywhere roles in India",
    icon: "home" as const,
  },
] as const;

export const SAMPLE_GUIDES = [
  {
    id: "nqt",
    kicker: "National qualifier",
    title: "How to prepare for TCS NQT-style assessments",
    summary:
      "Section weightage, cognitive syllabus themes, and how recent batches typically structure practice.",
  },
  {
    id: "resume",
    kicker: "Resume checklist",
    title: "Fresher resume checklist without full-time experience",
    summary:
      "How academic projects, coursework and public code can be structured for common ATS screens.",
  },
  {
    id: "coding",
    kicker: "Off-campus coding",
    title: "Preparing for off-campus coding rounds",
    summary:
      "Typical constraints on HackerRank, Codility and Mettl-style tests, without claiming a live course.",
  },
] as const;
