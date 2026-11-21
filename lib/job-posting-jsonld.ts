import type { PublicListing } from "@/lib/public-listings";
import { isValidCalendarDate } from "@/lib/helpers/date";

type JobPostingEmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "INTERN"
  | "CONTRACTOR"
  | "OTHER";

export type JobPostingJsonLd = {
  "@context": "https://schema.org";
  "@type": "JobPosting";
  title: string;
  description: string;
  url: string;
  datePosted: string;
  hiringOrganization: {
    "@type": "Organization";
    name: string;
  };
  employmentType?: JobPostingEmploymentType;
  validThrough?: string;
  jobLocation?: {
    "@type": "Place";
    address: {
      "@type": "PostalAddress";
      addressLocality?: string;
      addressRegion?: string;
      addressCountry: "IN";
    };
  };
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildDescription(job: PublicListing): string | null {
  const roleDescription = (job.roleDescription ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const responsibilities = (job.keyResponsibilities ?? "")
    .split(/\r\n|\n|\r/)
    .map((item) => item.trim())
    .filter(Boolean);
  const additionalQualifications = (job.additionalQualifications ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  // Google's job posting policies disallow incomplete descriptions. Do not
  // generate a posting from only a title, skills, or eligibility statement.
  if (roleDescription.length === 0 && responsibilities.length === 0) return null;

  const sections: string[] = [];
  if (roleDescription.length > 0) {
    sections.push(`<p><strong>Role Description</strong></p>${roleDescription.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}`);
  }
  if (responsibilities.length > 0) {
    sections.push(`<p><strong>Key Responsibilities</strong></p><ul>${responsibilities.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`);
  }
  if (additionalQualifications.length > 0) {
    sections.push(`<p><strong>Additional Qualifications</strong></p>${additionalQualifications.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}`);
  }

  const skills = [...new Set(job.skills.map((skill) => skill.trim()).filter(Boolean))];
  if (skills.length > 0) {
    sections.push(`<p><strong>Skills</strong></p><ul>${skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join("")}</ul>`);
  }

  const eligibility = job.eligibility.trim();
  if (eligibility && eligibility.toLowerCase() !== "not disclosed") {
    sections.push(`<p><strong>Eligibility</strong></p><p>${escapeHtml(eligibility)}</p>`);
  }

  return sections.join("");
}

function mapEmploymentType(value: PublicListing["employmentType"]): JobPostingEmploymentType | undefined {
  switch (value) {
    case "Full-Time": return "FULL_TIME";
    case "Part-Time": return "PART_TIME";
    case "Internship": return "INTERN";
    case "Contract": return "CONTRACTOR";
    case "Graduate Trainee": return "OTHER";
    default: return undefined;
  }
}

function mapIndianPhysicalLocation(location: string): JobPostingJsonLd["jobLocation"] {
  const parts = location.split(",").map((part) => part.trim()).filter(Boolean);
  const countryIndex = parts.findIndex((part) => /^india$/i.test(part));
  if (countryIndex < 0 || /remote/i.test(location)) return undefined;

  const locality = parts[0];
  const region = countryIndex > 1 ? parts[1] : undefined;
  return {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      ...(locality && !/^india$/i.test(locality) ? { addressLocality: locality } : {}),
      ...(region ? { addressRegion: region } : {}),
      addressCountry: "IN",
    },
  };
}

function mapValidThrough(deadline: string | undefined) {
  return deadline && /^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : undefined;
}

function mapDatePosted(datePosted: string | null | undefined) {
  return datePosted && isValidCalendarDate(datePosted) ? datePosted : undefined;
}

function hasApplicationUrl(value: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function buildJobPostingJsonLd(job: PublicListing): JobPostingJsonLd | null {
  const title = job.title.trim();
  const company = job.company.trim();
  const description = buildDescription(job);
  const employmentType = mapEmploymentType(job.employmentType);
  const datePosted = mapDatePosted(job.datePosted);
  const validThrough = mapValidThrough(job.deadline);
  const jobLocation = mapIndianPhysicalLocation(job.location);
  if (!title || !company || !description || !datePosted || !hasApplicationUrl(job.officialApplicationUrl)) return null;

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description,
    url: `https://www.freshersorbit.com/jobs/${encodeURIComponent(job.slug)}`,
    datePosted,
    hiringOrganization: {
      "@type": "Organization",
      name: company,
    },
    ...(employmentType ? { employmentType } : {}),
    ...(validThrough ? { validThrough } : {}),
    ...(jobLocation ? { jobLocation } : {}),
  };
}

export function serializeJobPostingJsonLd(jobPosting: JobPostingJsonLd) {
  return JSON.stringify(jobPosting).replace(/[<>&\u2028\u2029]/g, (character) => {
    switch (character) {
      case "<": return "\\u003c";
      case ">": return "\\u003e";
      case "&": return "\\u0026";
      case "\u2028": return "\\u2028";
      case "\u2029": return "\\u2029";
      default: return character;
    }
  });
}
