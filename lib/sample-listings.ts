export type SampleListing = {
  id: string;
  slug: string;
  company: string;
  initial: string;
  location: string;
  city: "bengaluru" | "hyderabad" | "pune" | "chennai" | "remote";
  employmentType: "Full-Time" | "Internship" | "Off-Campus Drive";
  category: "it-software" | "internships" | "drives" | "remote";
  batch: string[];
  title: string;
  eligibility: string;
  educationCutoff?: string;
  backlogsAllowed?: string;
  compensationLabel: string;
  compensationValue: string;
  compensationDetails?: string;
  deadline?: string;
  source?: string;
  reviewDate?: string;
  badge?: string;
  tags: string[];
  skills: string[];
  description: string;
  responsibilities?: string[];
  selectionProcess?: string[];
  officialApplicationUrl: string | null;
  isOpen: boolean;
  isVerified: boolean;
  isIllustrative: boolean;
  highlighted?: boolean;
};

/**
 * Layout-only placeholder cards. These are illustrative samples for interface demonstration,
 * not live vacancies, and must not be presented as live recruitment claims.
 */
export const SAMPLE_LISTINGS: SampleListing[] = [
  {
    id: "sample-cognizant",
    slug: "cognizant-graduate-trainee-cloud-systems",
    company: "Cognizant",
    initial: "C",
    location: "Bengaluru · Hybrid · Full-Time",
    city: "bengaluru",
    employmentType: "Full-Time",
    category: "it-software",
    batch: ["2026", "2027"],
    title: "Graduate Trainee Engineer - Cloud Systems",
    eligibility: "B.E / B.Tech (2026/2027)",
    educationCutoff: "60% or 6.0 CGPA across 10th, 12th, and UG with no standing arrears",
    backlogsAllowed: "No active backlogs permitted at the time of joining",
    compensationLabel: "CTC Package",
    compensationValue: "₹4.2 - ₹5.0 LPA",
    compensationDetails: "Includes standard entry-level base pay and performance component as disclosed in illustrative notice",
    deadline: "15 Nov 2026 (Sample)",
    source: "Disclosed by employer",
    reviewDate: "25 Oct 2026",
    badge: "Active",
    tags: ["Cloud Infrastructure", "AWS / Azure", "Sample Card"],
    skills: ["Cloud Infrastructure", "AWS", "Azure", "Linux", "Networking Basics"],
    description:
      "This is an illustrative entry-level role profile modeling a Cloud Infrastructure Trainee track. Trainees assist in provisioning cloud virtual environments, maintaining monitoring telemetry, and debugging pipeline builds under senior engineering guidance.",
    responsibilities: [
      "Assist in monitoring cloud infrastructure instances and container clusters.",
      "Support configuration management scripts using Bash and infrastructure tooling.",
      "Document deployment procedures and assist in automated incident responses.",
      "Collaborate with multi-disciplinary engineering pods to ensure system uptime.",
    ],
    selectionProcess: [
      "Cognitive Ability & Logical Reasoning Assessment",
      "Cloud & Fundamentals Technical Screening",
      "Technical Problem-Solving Discussion",
      "HR & Candidate Induction Briefing",
    ],
    officialApplicationUrl: null,
    isOpen: true,
    isVerified: true,
    isIllustrative: true,
  },
  {
    id: "sample-oracle",
    slug: "oracle-associate-software-engineer",
    company: "Oracle India",
    initial: "O",
    location: "Hyderabad · Hybrid",
    city: "hyderabad",
    employmentType: "Full-Time",
    category: "it-software",
    batch: ["2026"],
    title: "Associate Software Engineer",
    eligibility: "B.Tech / MCA (2026 Batch)",
    educationCutoff: "65% or equivalent grade throughout academic record",
    backlogsAllowed: "Zero active backlogs at time of assessment",
    compensationLabel: "Salary Guidance",
    compensationValue: "Salary Undisclosed",
    compensationDetails: "Compensation benchmarked to enterprise software associate engineer brackets; exact package not disclosed publicly",
    deadline: "20 Nov 2026 (Sample)",
    source: "Oracle ATS Direct",
    reviewDate: "24 Oct 2026",
    badge: "Enterprise",
    tags: ["Java", "SQL Database", "Sample Card"],
    skills: ["Java", "SQL", "Data Structures", "OOP", "Relational Databases"],
    description:
      "An illustrative associate role modeling enterprise platform engineering. Associate software engineers work within product engineering teams developing backend microservices, SQL optimizations, and modular API integrations.",
    responsibilities: [
      "Develop and maintain Java-based enterprise services and REST endpoints.",
      "Author performant SQL queries, triggers, and schema migrations.",
      "Write unit tests and participate in peer code reviews.",
      "Troubleshoot distributed transaction logs and performance bottlenecks.",
    ],
    selectionProcess: [
      "Online Coding & Data Structures Challenge",
      "Core Computer Science Technical Round (OOP, DBMS, OS)",
      "System Design & Architecture Discussion",
      "Values & Hiring Manager Conversation",
    ],
    officialApplicationUrl: null,
    isOpen: true,
    isVerified: true,
    isIllustrative: true,
  },
  {
    id: "sample-zoho",
    slug: "zoho-front-end-developer-intern",
    company: "Zoho Corporation",
    initial: "Z",
    location: "Chennai · On-site",
    city: "chennai",
    employmentType: "Internship",
    category: "internships",
    batch: ["2026", "2027"],
    title: "Front-End Developer Intern (6 Months)",
    eligibility: "Any Graduate (2026, 2027)",
    educationCutoff: "No strict minimum cutoff; evaluation based on coding proficiency",
    backlogsAllowed: "Active backlogs considered subject to project completion timeline",
    compensationLabel: "Stipend",
    compensationValue: "₹25,000 / month",
    compensationDetails: "Fixed monthly stipend for the 6-month internship period with evaluation for pre-placement offers (PPO)",
    deadline: "10 Nov 2026 (Sample)",
    source: "PPO Opportunity",
    reviewDate: "26 Oct 2026",
    badge: "Internship",
    tags: ["JavaScript / React", "CSS3 / DOM", "Sample Card"],
    skills: ["JavaScript", "React", "CSS3", "HTML5", "DOM Manipulation", "TypeScript"],
    description:
      "An illustrative internship position modeling modern web frontend UI development. Interns learn to build responsive, accessible, high-performance web components and contribute directly to customer-facing SaaS product modules.",
    responsibilities: [
      "Implement user interface components matching approved design specifications.",
      "Ensure web accessibility (WCAG) and cross-browser visual consistency.",
      "Optimize frontend bundle sizes and client-side rendering performance.",
      "Integrate asynchronous JSON APIs with state management patterns.",
    ],
    selectionProcess: [
      "Basic Programming & Problem-Solving Round",
      "Live Machine Coding & UI Implementation Task",
      "Technical Review of Code Structure and Logic",
      "Cultural Alignment & Team Discussion",
    ],
    officialApplicationUrl: null,
    isOpen: true,
    isVerified: true,
    isIllustrative: true,
  },
  {
    id: "sample-cisco",
    slug: "cisco-off-campus-sde-1-drive",
    company: "Cisco Systems",
    initial: "C",
    location: "Bengaluru / Remote Option",
    city: "bengaluru",
    employmentType: "Off-Campus Drive",
    category: "drives",
    batch: ["2026"],
    title: "Off-Campus SDE 1 Drive",
    eligibility: "2026 Grads (B.Tech / M.Tech)",
    educationCutoff: "70% or 7.0 CGPA minimum in B.Tech / M.Tech (CS, IT, ECE, EEE)",
    backlogsAllowed: "Zero active backlogs allowed at registration",
    compensationLabel: "CTC Package",
    compensationValue: "₹12.0 - ₹14.5 LPA",
    compensationDetails: "Includes basic pay, annual performance bonus, and stock unit allocations typical of tier-1 product drives",
    deadline: "31 Oct 2026 (Sample)",
    source: "Online Assessment",
    reviewDate: "23 Oct 2026",
    badge: "Closing Soon • 31 Oct",
    tags: ["C++ / Java / Python", "Data Structures", "Fast-Track Test"],
    skills: ["C++", "Java", "Python", "Algorithms", "Computer Networks", "Concurrency"],
    description:
      "An illustrative off-campus hiring drive modeling high-throughput systems software engineering. Selected engineers work on networking software stacks, operating system kernels, and distributed control planes.",
    responsibilities: [
      "Design and implement core network protocols and telemetry subsystems.",
      "Write high-throughput, low-latency C++ and Python services.",
      "Diagnose memory leaks, concurrency race conditions, and packet drops.",
      "Collaborate with international teams to deliver quarterly firmware updates.",
    ],
    selectionProcess: [
      "National Online Coding Assessment (Algorithms & Data Structures)",
      "Technical Interview 1: Data Structures, Algorithms, & OS Concepts",
      "Technical Interview 2: Computer Networking & Problem Solving",
      "Executive Leadership & Behavioral Interview",
    ],
    officialApplicationUrl: null,
    isOpen: true,
    isVerified: true,
    isIllustrative: true,
    highlighted: true,
  },
  {
    id: "sample-infosys",
    slug: "infosys-systems-engineer-trainee",
    company: "Infosys",
    initial: "I",
    location: "Pune / Mysuru · Hybrid",
    city: "pune",
    employmentType: "Full-Time",
    category: "it-software",
    batch: ["2026"],
    title: "Systems Engineer Trainee",
    eligibility: "B.E / B.Tech / MCA (2026)",
    educationCutoff: "60% or 6.0 CGPA in 10th, 12th, and Graduation",
    backlogsAllowed: "No active backlogs allowed at the time of onboarding",
    compensationLabel: "CTC Package",
    compensationValue: "₹3.6 - ₹4.0 LPA",
    compensationDetails: "Standard systems engineer compensation inclusive of residential foundation training program at Mysuru",
    deadline: "12 Nov 2026 (Sample)",
    source: "Pan-India Hiring",
    reviewDate: "22 Oct 2026",
    badge: "National Drive",
    tags: ["Foundation Training", "Mysuru Campus", "Sample Card"],
    skills: ["Python", "Java", "Database Basics", "Problem Solving", "SDLC"],
    description:
      "An illustrative national-scale recruitment profile modeling enterprise consulting and systems engineering. Trainees complete intensive residential curriculum covering software fundamentals, cloud architectures, and domain specializations.",
    responsibilities: [
      "Participate in full-time technology foundation training curriculum.",
      "Complete hands-on milestones in software engineering and database design.",
      "Graduate to client project allocation across banking, healthcare, or retail practices.",
      "Maintain adherence to quality assurance and security compliance frameworks.",
    ],
    selectionProcess: [
      "Online Test (Mathematical Ability, Reasoning, Verbal, Pseudocode)",
      "Technical Interview on College Projects and Core CS Subjects",
      "HR Documentation Verification and Onboarding Offer",
    ],
    officialApplicationUrl: null,
    isOpen: true,
    isVerified: true,
    isIllustrative: true,
  },
  {
    id: "sample-juspay",
    slug: "juspay-associate-software-engineer-backend",
    company: "Juspay Technologies",
    initial: "J",
    location: "Bengaluru · On-site",
    city: "bengaluru",
    employmentType: "Full-Time",
    category: "drives",
    batch: ["2026", "2027"],
    title: "Associate Software Engineer (Backend)",
    eligibility: "2026 / 2027 Batches",
    educationCutoff: "No strict cutoff; evaluated purely through functional coding challenge",
    backlogsAllowed: "Students with backlogs eligible if cleared prior to date of joining",
    compensationLabel: "CTC Package",
    compensationValue: "₹13.0 - ₹17.0 LPA",
    compensationDetails: "Competitive startup compensation including base salary, performance incentives, and employee health benefits",
    deadline: "18 Nov 2026 (Sample)",
    source: "Hiring Challenge",
    reviewDate: "26 Oct 2026",
    badge: "Challenge Drive",
    tags: ["Functional Programming", "Haskell / PureScript", "Sample Card"],
    skills: ["Functional Programming", "Haskell", "PureScript", "Distributed Systems", "PostgreSQL"],
    description:
      "An illustrative engineering challenge profile modeling mission-critical payments infrastructure. Engineers build high-availability transaction engines handling billions of monthly financial events using purely functional paradigms.",
    responsibilities: [
      "Build mathematically sound, fault-tolerant backend transaction processors.",
      "Write clean, strongly typed code in Haskell and PureScript.",
      "Model payment state machines with zero-loss consistency guarantees.",
      "Benchmark throughput and tune database query execution plans.",
    ],
    selectionProcess: [
      "Online Functional Programming Challenge",
      "Deep Dive Technical Round: Concurrency, State Machines & Type Systems",
      "System Architecture & Problem Solving Assignment",
      "Founder / Culture Alignment Interview",
    ],
    officialApplicationUrl: null,
    isOpen: true,
    isVerified: true,
    isIllustrative: true,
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

export function getAllListings(): SampleListing[] {
  return SAMPLE_LISTINGS;
}

export function getListingBySlug(slug: string): SampleListing | undefined {
  return SAMPLE_LISTINGS.find((listing) => listing.slug === slug);
}

export function getAllListingSlugs(): string[] {
  return SAMPLE_LISTINGS.map((listing) => listing.slug);
}
