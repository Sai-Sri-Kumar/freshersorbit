export type SampleListing = {
  id: string;
  company: string;
  initial: string;
  location: string;
  title: string;
  eligibility: string;
  compensationLabel: string;
  compensationValue: string;
  deadline?: string;
  source?: string;
  reviewDate?: string;
  badge?: string;
  tags: string[];
  highlighted?: boolean;
};

/**
 * Layout-only placeholder cards. These are illustrative samples for interface demonstration,
 * not live vacancies, and must not be presented as live recruitment claims.
 */
export const SAMPLE_LISTINGS: SampleListing[] = [
  {
    id: "sample-cognizant",
    company: "Cognizant",
    initial: "C",
    location: "Bengaluru · Hybrid · Full-Time",
    title: "Graduate Trainee Engineer - Cloud Systems",
    eligibility: "B.E / B.Tech (2026/2027)",
    compensationLabel: "CTC Package",
    compensationValue: "₹4.2 - ₹5.0 LPA",
    deadline: "15 Nov 2026 (Sample)",
    source: "Disclosed by employer",
    reviewDate: "25 Oct 2026",
    badge: "Active",
    tags: ["Cloud Infrastructure", "AWS / Azure", "Sample Card"],
  },
  {
    id: "sample-oracle",
    company: "Oracle India",
    initial: "O",
    location: "Hyderabad · Hybrid",
    title: "Associate Software Engineer",
    eligibility: "B.Tech / MCA (2026 Batch)",
    compensationLabel: "Salary Guidance",
    compensationValue: "Salary Undisclosed",
    deadline: "20 Nov 2026 (Sample)",
    source: "Oracle ATS Direct",
    reviewDate: "24 Oct 2026",
    badge: "Enterprise",
    tags: ["Java", "SQL Database", "Sample Card"],
  },
  {
    id: "sample-zoho",
    company: "Zoho Corporation",
    initial: "Z",
    location: "Chennai · On-site",
    title: "Front-End Developer Intern (6 Months)",
    eligibility: "Any Graduate (2026, 2027)",
    compensationLabel: "Stipend",
    compensationValue: "₹25,000 / month",
    deadline: "10 Nov 2026 (Sample)",
    source: "PPO Opportunity",
    reviewDate: "26 Oct 2026",
    badge: "Internship",
    tags: ["JavaScript / React", "CSS3 / DOM", "Sample Card"],
  },
  {
    id: "sample-cisco",
    company: "Cisco Systems",
    initial: "C",
    location: "Bengaluru / Remote Option",
    title: "Off-Campus SDE 1 Drive",
    eligibility: "2026 Grads (B.Tech / M.Tech)",
    compensationLabel: "CTC Package",
    compensationValue: "₹12.0 - ₹14.5 LPA",
    deadline: "31 Oct 2026 (Sample)",
    source: "Online Assessment",
    reviewDate: "23 Oct 2026",
    badge: "Closing Soon • 31 Oct",
    tags: ["C++ / Java / Python", "Data Structures", "Fast-Track Test"],
    highlighted: true,
  },
  {
    id: "sample-infosys",
    company: "Infosys",
    initial: "I",
    location: "Pune / Mysuru · Hybrid",
    title: "Systems Engineer Trainee",
    eligibility: "B.E / B.Tech / MCA (2026)",
    compensationLabel: "CTC Package",
    compensationValue: "₹3.6 - ₹4.0 LPA",
    deadline: "12 Nov 2026 (Sample)",
    source: "Pan-India Hiring",
    reviewDate: "22 Oct 2026",
    badge: "National Drive",
    tags: ["Foundation Training", "Mysuru Campus", "Sample Card"],
  },
  {
    id: "sample-juspay",
    company: "Juspay Technologies",
    initial: "J",
    location: "Bengaluru · On-site",
    title: "Associate Software Engineer (Backend)",
    eligibility: "2026 / 2027 Batches",
    compensationLabel: "CTC Package",
    compensationValue: "₹13.0 - ₹17.0 LPA",
    deadline: "18 Nov 2026 (Sample)",
    source: "Hiring Challenge",
    reviewDate: "26 Oct 2026",
    badge: "Challenge Drive",
    tags: ["Functional Programming", "Haskell / PureScript", "Sample Card"],
  },
];

export const SAMPLE_FILTERS = [
  "All Roles",
  "IT & Software",
  "Graduate Internships",
  "2026 Batch",
  "2027 Batch",
  "Remote Entry",
] as const;

export const SAMPLE_CATEGORIES = [
  {
    id: "it-software",
    title: "IT & Software",
    description: "SDE, Web, Cloud & QA roles across established enterprises.",
    count: "84 curated listings",
    icon: "code" as const,
  },
  {
    id: "internships",
    title: "Graduate Internships",
    description: "Direct stipend positions with documented PPO conversion paths.",
    count: "38 curated listings",
    icon: "briefcase" as const,
  },
  {
    id: "drives",
    title: "2026/2027 Drives",
    description: "National qualifiers, off-campus challenges, and bulk assessments.",
    count: "26 curated listings",
    icon: "megaphone" as const,
  },
  {
    id: "remote",
    title: "Remote Tech Roles",
    description: "Distributed positions open for graduates across India.",
    count: "19 curated listings",
    icon: "home" as const,
  },
] as const;

export const SAMPLE_GUIDES = [
  {
    id: "nqt",
    kicker: "TCS NQT Blueprint",
    readTime: "8 min read",
    title: "How to Prepare for TCS NQT 2026/2027",
    summary:
      "Section-wise weightage breakdown, cognitive syllabus, and recurring pattern questions from recent recruitment batches.",
  },
  {
    id: "resume",
    kicker: "Fresher Resume Checklist",
    readTime: "5 min read",
    title: "Fresher Resume Checklist Without Experience",
    summary:
      "Structure academic capstone projects, open-source GitHub commits, and coursework to reliably clear enterprise ATS filters.",
  },
  {
    id: "coding",
    kicker: "Off-Campus Coding",
    readTime: "11 min read",
    title: "Cracking Off-Campus Coding Rounds",
    summary:
      "Battle-tested test cases for HackerRank, Codility, and Mettl assessments with typical time constraints and edge case patterns.",
  },
] as const;
