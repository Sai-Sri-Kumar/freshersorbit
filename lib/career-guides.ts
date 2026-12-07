export const CAREER_GUIDE_CONTENT_VERSION = 1;

export type CareerGuidePublicationStatus = "draft" | "published";

export interface CareerGuidePracticalWorkItem {
  title: string;
  description: string;
  skills?: string[];
}

export type CareerGuideProject = CareerGuidePracticalWorkItem;

export type CareerGuidePracticalWork = {
  title: string;
  description?: string;
  items: CareerGuidePracticalWorkItem[];
};

export type CareerGuideInterviewQuestion = {
  question: string;
  answer_outline?: string;
};

export type CareerGuideRoadmapStage = {
  stage: string;
  outcome?: string;
  steps: string[];
};

export type CareerGuideResource = {
  name: string;
  description: string;
  url: string;
  category?: string;
};

export type CareerGuideCareerGrowth = {
  introduction?: string;
  paths?: string[];
  quick_advice?: string;
};

export type CareerGuideRoleOverviewSubsection = {
  title: string;
  description: string;
};

export type CareerGuideRoleOverview = {
  introduction?: string;
  subsections: CareerGuideRoleOverviewSubsection[];
};

export type CareerGuideSkillGroup = {
  category: string;
  skills: string[];
};

export type CareerGuideContent = {
  role_overview?: CareerGuideRoleOverview;
  skills_required?: CareerGuideSkillGroup[];
  skills_required_tip?: string;
  programming_languages_and_tools?: {
    languages?: string[];
    tools?: string[];
  };
  core_concepts?: string[];
  practical_projects?: CareerGuideProject[];
  practical_projects_tip?: string;
  practical_work?: CareerGuidePracticalWork;
  interview_preparation?: string[];
  interview_questions?: CareerGuideInterviewQuestion[];
  resume_preparation?: string[];
  resume_preparation_tip?: string;
  learning_roadmap?: CareerGuideRoadmapStage[];
  interview_checklist?: string[];
  recommended_resources?: CareerGuideResource[];
  career_growth?: CareerGuideCareerGrowth;
  final_advice?: string;
};

type CareerGuideBase = {
  id: string;
  title: string;
  slug: string;
  role_family_id: string | null;
  /** Legacy synchronized slug retained for public and database compatibility. */
  role_family: string;
  short_description: string;
  content: CareerGuideContent;
  content_version: number;
  meta_title: string | null;
  meta_description: string | null;
  created_at: string;
  updated_at: string;
};

export type DraftCareerGuide = CareerGuideBase & {
  publication_status: "draft";
  published_at: string | null;
};

export type PublishedCareerGuide = CareerGuideBase & {
  publication_status: "published";
  published_at: string;
  content: CareerGuideContent & {
    role_overview: CareerGuideRoleOverview;
    skills_required: CareerGuideSkillGroup[];
    interview_checklist: string[];
    recommended_resources: CareerGuideResource[];
    career_growth: CareerGuideCareerGrowth & {
      introduction: string;
      paths: string[];
      quick_advice: string;
    };
    final_advice: string;
  };
};

/** Public card fields; intentionally excludes the structured JSONB body. */
export type CareerGuideDirectoryEntry = Pick<
  CareerGuideBase,
  "id" | "title" | "slug" | "role_family" | "short_description"
> & { published_at: string };

export type CareerGuide = DraftCareerGuide | PublishedCareerGuide;

export type CareerGuideWriteInput = {
  title: string;
  slug: string;
  role_family_id: string;
  short_description: string;
  content: CareerGuideContent;
  publication_status: CareerGuidePublicationStatus;
  meta_title: string | null;
  meta_description: string | null;
};

export type CareerGuideValidationResult =
  | { isValid: true; data: CareerGuide; errors: Record<string, never> }
  | { isValid: false; errors: Record<string, string> };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMESTAMP_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2})(?::?(\d{2}))?)$/i;

const CAREER_GUIDE_KEYS = [
  "id",
  "title",
  "slug",
  "role_family_id",
  "role_family",
  "short_description",
  "content",
  "content_version",
  "publication_status",
  "meta_title",
  "meta_description",
  "created_at",
  "updated_at",
  "published_at",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const match = TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, , , offsetHourText, offsetMinuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const offsetHour = offsetHourText === undefined ? 0 : Number(offsetHourText);
  const offsetMinute = offsetMinuteText === undefined ? 0 : Number(offsetMinuteText);

  if (year === 0 || month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) return false;
  if (offsetHour > 23 || offsetMinute > 59) return false;

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day < 1 || day > daysInMonth[month - 1]) return false;

  return !Number.isNaN(Date.parse(value));
}

/** Shared strict timestamp check for public metadata-only guide queries. */
export function isValidCareerGuideTimestamp(value: unknown): value is string {
  return isTimestamp(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/** Normalize cleared optional CMS fields without weakening record validation. */
export function normalizeCareerGuideContentForSubmission<T>(value: T): T {
  if (!isRecord(value)) return value;

  const normalized: Record<string, unknown> = { ...value };
  const removeBlankItems = (items: unknown) => Array.isArray(items)
    ? items.filter((item) => typeof item !== "string" || item.trim().length > 0)
    : items;

  for (const tipKey of ["skills_required_tip", "practical_projects_tip", "resume_preparation_tip"] as const) {
    if (typeof value[tipKey] === "string") {
      const trimmed = value[tipKey].trim();
      if (trimmed.length > 0) normalized[tipKey] = trimmed;
      else delete normalized[tipKey];
    }
  }

  if (isRecord(value.programming_languages_and_tools)) {
    const grouped = { ...value.programming_languages_and_tools };
    for (const key of ["languages", "tools"] as const) {
      if (Object.hasOwn(grouped, key)) grouped[key] = removeBlankItems(grouped[key]);
    }
    normalized.programming_languages_and_tools = grouped;
  }

  if (Array.isArray(value.practical_projects)) {
    if (value.practical_projects.length === 0) {
      delete normalized.practical_projects;
    } else {
      normalized.practical_projects = value.practical_projects.map((project) => {
        if (!isRecord(project) || !Object.hasOwn(project, "skills")) return project;
        return { ...project, skills: removeBlankItems(project.skills) };
      });
    }
  }

  if (Array.isArray(value.interview_questions)) {
    normalized.interview_questions = value.interview_questions.map((item) => {
      if (!isRecord(item) || typeof item.answer_outline !== "string" || item.answer_outline.trim().length > 0) return item;
      const question = { ...item };
      delete question.answer_outline;
      return question;
    });
  }

  if (Array.isArray(value.learning_roadmap)) {
    normalized.learning_roadmap = value.learning_roadmap.map((stage) => {
      if (!isRecord(stage) || typeof stage.outcome !== "string" || stage.outcome.trim().length > 0) return stage;
      const roadmapStage = { ...stage };
      delete roadmapStage.outcome;
      return roadmapStage;
    });
  }

  if (Array.isArray(value.interview_checklist)) {
    normalized.interview_checklist = removeBlankItems(value.interview_checklist);
  }

  if (Array.isArray(value.recommended_resources)) {
    normalized.recommended_resources = value.recommended_resources.map((resource) => {
      if (!isRecord(resource)) return resource;
      const res = { ...resource };
      if (typeof res.category === "string" && res.category.trim().length === 0) {
        delete res.category;
      }
      return res;
    });
  }

  if (isRecord(value.career_growth)) {
    const growth = { ...value.career_growth };
    if (Array.isArray(growth.paths)) growth.paths = removeBlankItems(growth.paths);
    normalized.career_growth = growth;
  }

  return normalized as T;
}

function checkAllowedKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
  path: string,
  errors: Record<string, string>,
) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors[path ? `${path}.${key}` : key] = "Unsupported field.";
  }
}

function validateStringArray(
  value: unknown,
  path: string,
  errors: Record<string, string>,
  allowIncomplete = false,
): string[] | undefined {
  if (!Array.isArray(value)) {
    errors[path] = "Must be an array of non-empty strings.";
    return undefined;
  }

  value.forEach((item, index) => {
    if (allowIncomplete ? typeof item !== "string" : !isNonEmptyString(item)) {
      errors[`${path}[${index}]`] = allowIncomplete ? "Must be text." : "Must be a non-empty string.";
    }
  });
  return value as string[];
}

function validateOptionalStringArray(value: unknown, path: string, errors: Record<string, string>) {
  if (!Array.isArray(value)) {
    errors[path] = "Must be an array of text values.";
    return;
  }
  value.forEach((item, index) => {
    if (typeof item !== "string") errors[`${path}[${index}]`] = "Must be text.";
  });
}

function countNonEmptyStrings(value: unknown): number {
  return Array.isArray(value) ? value.filter(isNonEmptyString).length : 0;
}

function countValidProjects(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  return value.filter((project) => isRecord(project)
    && isNonEmptyString(project.title)
    && isNonEmptyString(project.description)
    && (!Object.hasOwn(project, "skills") || (Array.isArray(project.skills) && project.skills.every((skill) => typeof skill === "string")))).length;
}

function countValidQuestions(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  return value.filter((question) => isRecord(question)
    && isNonEmptyString(question.question)
    && (!Object.hasOwn(question, "answer_outline") || typeof question.answer_outline === "string")).length;
}

function countValidRoadmapStages(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  return value.filter((stage) => isRecord(stage)
    && isNonEmptyString(stage.stage)
    && Array.isArray(stage.steps)
    && countNonEmptyStrings(stage.steps) >= 1
    && (!Object.hasOwn(stage, "outcome") || typeof stage.outcome === "string")).length;
}

function countValidResources(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  return value.filter((res) => isRecord(res)
    && isNonEmptyString(res.name)
    && isNonEmptyString(res.description)
    && isValidHttpUrl(res.url)
    && (!Object.hasOwn(res, "category") || typeof res.category === "string")).length;
}

function validateContent(value: unknown, status: CareerGuidePublicationStatus, errors: Record<string, string>): CareerGuideContent | undefined {
  if (!isRecord(value)) {
    errors.content = "Must be a JSON object.";
    return undefined;
  }

  const contentKeys = [
    "role_overview",
    "skills_required",
    "skills_required_tip",
    "programming_languages_and_tools",
    "core_concepts",
    "practical_projects",
    "practical_projects_tip",
    "practical_work",
    "interview_preparation",
    "interview_questions",
    "resume_preparation",
    "resume_preparation_tip",
    "learning_roadmap",
    "interview_checklist",
    "recommended_resources",
    "career_growth",
    "final_advice",
  ] as const;
  checkAllowedKeys(value, contentKeys, "content", errors);

  if (Object.hasOwn(value, "role_overview")) {
    const roleOverview = value.role_overview;
    if (!isRecord(roleOverview)) {
      errors["content.role_overview"] = "Must be an object with optional introduction and subsection array.";
    } else {
      checkAllowedKeys(roleOverview, ["introduction", "subsections"], "content.role_overview", errors);
      if (Object.hasOwn(roleOverview, "introduction") && typeof roleOverview.introduction !== "string") {
        errors["content.role_overview.introduction"] = "Must be text.";
      }
      if (!Object.hasOwn(roleOverview, "subsections") || !Array.isArray(roleOverview.subsections)) {
        errors["content.role_overview.subsections"] = "Must be an array of subsection objects.";
      } else {
        roleOverview.subsections.forEach((subsection, index) => {
          const path = `content.role_overview.subsections[${index}]`;
          if (!isRecord(subsection)) {
            errors[path] = "Must be an object.";
            return;
          }
          checkAllowedKeys(subsection, ["title", "description"], path, errors);
          if (status === "published" ? !isNonEmptyString(subsection.title) : typeof subsection.title !== "string") {
            errors[`${path}.title`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
          }
          if (status === "published" ? !isNonEmptyString(subsection.description) : typeof subsection.description !== "string") {
            errors[`${path}.description`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
          }
        });
      }
    }
  }
  if (status === "published") {
    const overview = isRecord(value.role_overview) ? value.role_overview : null;
    const subsections = overview && Array.isArray(overview.subsections) ? overview.subsections : [];
    const validSubsections = subsections.filter((subsection) => isRecord(subsection)
      && isNonEmptyString(subsection.title)
      && isNonEmptyString(subsection.description)).length;
    if (validSubsections < 1) {
      errors["content.role_overview.subsections"] = "Add at least 1 valid Role Overview subsection before publishing.";
    }
  }

  for (const tipKey of ["skills_required_tip", "practical_projects_tip", "resume_preparation_tip"] as const) {
    if (Object.hasOwn(value, tipKey) && typeof value[tipKey] !== "string") {
      errors[`content.${tipKey}`] = "Must be text.";
    }
  }

  for (const key of ["core_concepts", "interview_preparation", "resume_preparation"] as const) {
    if (Object.hasOwn(value, key)) validateStringArray(value[key], `content.${key}`, errors, status === "draft");
  }

  if (Object.hasOwn(value, "skills_required")) {
    if (!Array.isArray(value.skills_required)) {
      errors["content.skills_required"] = "Must be an array of skill groups.";
    } else {
      value.skills_required.forEach((group, index) => {
        const path = `content.skills_required[${index}]`;
        if (!isRecord(group)) {
          errors[path] = "Must be an object.";
          return;
        }
        checkAllowedKeys(group, ["category", "skills"], path, errors);
        if (status === "published" ? !isNonEmptyString(group.category) : typeof group.category !== "string") {
          errors[`${path}.category`] = status === "published" ? "Must be a non-empty category title." : "Must be text.";
        }
        if (!Object.hasOwn(group, "skills")) {
          errors[`${path}.skills`] = "Is required for each skill group.";
        } else {
          validateStringArray(group.skills, `${path}.skills`, errors, status === "draft");
          if (status === "published" && countNonEmptyStrings(group.skills) < 1) {
            errors[`${path}.skills`] = "Each published skill group requires at least 1 non-empty skill.";
          }
        }
      });
    }
  }

  if (Object.hasOwn(value, "programming_languages_and_tools")) {
    const grouped = value.programming_languages_and_tools;
    if (!isRecord(grouped)) {
      errors["content.programming_languages_and_tools"] = "Must be an object with optional languages and tools arrays.";
    } else {
      checkAllowedKeys(grouped, ["languages", "tools"], "content.programming_languages_and_tools", errors);
      for (const key of ["languages", "tools"] as const) {
        if (Object.hasOwn(grouped, key)) {
          validateStringArray(grouped[key], `content.programming_languages_and_tools.${key}`, errors, status === "draft");
        }
      }
    }
  }

  if (Object.hasOwn(value, "practical_projects")) {
    if (!Array.isArray(value.practical_projects)) {
      errors["content.practical_projects"] = "Must be an array of project objects.";
    } else {
      value.practical_projects.forEach((project, index) => {
        const path = `content.practical_projects[${index}]`;
        if (!isRecord(project)) {
          errors[path] = "Must be an object.";
          return;
        }
        checkAllowedKeys(project, ["title", "description", "skills"], path, errors);
        if (status === "published" ? !isNonEmptyString(project.title) : typeof project.title !== "string") {
          errors[`${path}.title`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
        }
        if (status === "published" ? !isNonEmptyString(project.description) : typeof project.description !== "string") {
          errors[`${path}.description`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
        }
        if (Object.hasOwn(project, "skills")) validateOptionalStringArray(project.skills, `${path}.skills`, errors);
      });
    }
  }

  if (Object.hasOwn(value, "practical_work")) {
    const practicalWork = value.practical_work;
    const path = "content.practical_work";
    if (!isRecord(practicalWork)) {
      errors[path] = "Must be an object with a title, optional description, and items array.";
    } else {
      checkAllowedKeys(practicalWork, ["title", "description", "items"], path, errors);
      if (!isNonEmptyString(practicalWork.title)) {
        errors[`${path}.title`] = "Must be a non-empty string.";
      }
      if (Object.hasOwn(practicalWork, "description") && typeof practicalWork.description !== "string") {
        errors[`${path}.description`] = "Must be text when provided.";
      }
      if (!Object.hasOwn(practicalWork, "items") || !Array.isArray(practicalWork.items)) {
        errors[`${path}.items`] = "Must be an array of practical work items.";
      } else {
        practicalWork.items.forEach((item, index) => {
          const itemPath = `${path}.items[${index}]`;
          if (!isRecord(item)) {
            errors[itemPath] = "Must be an object.";
            return;
          }
          checkAllowedKeys(item, ["title", "description", "skills"], itemPath, errors);
          if (status === "published" ? !isNonEmptyString(item.title) : typeof item.title !== "string") {
            errors[`${itemPath}.title`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
          }
          if (status === "published" ? !isNonEmptyString(item.description) : typeof item.description !== "string") {
            errors[`${itemPath}.description`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
          }
          if (Object.hasOwn(item, "skills")) {
            validateOptionalStringArray(item.skills, `${itemPath}.skills`, errors);
          }
        });

        if (status === "published" && countValidProjects(practicalWork.items) < 2) {
          errors[`${path}.items`] = "Add at least 2 valid practical work items before publishing.";
        }
      }
    }
  }

  if (Object.hasOwn(value, "interview_questions")) {
    if (!Array.isArray(value.interview_questions)) {
      errors["content.interview_questions"] = "Must be an array of question objects.";
    } else {
      value.interview_questions.forEach((item, index) => {
        const path = `content.interview_questions[${index}]`;
        if (!isRecord(item)) {
          errors[path] = "Must be an object.";
          return;
        }
        checkAllowedKeys(item, ["question", "answer_outline"], path, errors);
        if (status === "published" ? !isNonEmptyString(item.question) : typeof item.question !== "string") {
          errors[`${path}.question`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
        }
        if (Object.hasOwn(item, "answer_outline") && typeof item.answer_outline !== "string") {
          errors[`${path}.answer_outline`] = "Must be text when provided.";
        }
      });
    }
  }

  if (Object.hasOwn(value, "learning_roadmap")) {
    if (!Array.isArray(value.learning_roadmap)) {
      errors["content.learning_roadmap"] = "Must be an array of roadmap stages.";
    } else {
      value.learning_roadmap.forEach((stage, index) => {
        const path = `content.learning_roadmap[${index}]`;
        if (!isRecord(stage)) {
          errors[path] = "Must be an object.";
          return;
        }
        checkAllowedKeys(stage, ["stage", "outcome", "steps"], path, errors);
        if (status === "published" ? !isNonEmptyString(stage.stage) : typeof stage.stage !== "string") {
          errors[`${path}.stage`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
        }
        if (Object.hasOwn(stage, "outcome") && typeof stage.outcome !== "string") {
          errors[`${path}.outcome`] = "Must be text when provided.";
        }
        if (Object.hasOwn(stage, "steps")) {
          validateStringArray(stage.steps, `${path}.steps`, errors, status === "draft");
          if (status === "published" && countNonEmptyStrings(stage.steps) < 1) {
            errors[`${path}.steps`] = "Each roadmap stage requires at least 1 non-empty step before publishing.";
          }
        }
        else errors[`${path}.steps`] = "Is required for each roadmap stage.";
      });
    }
  }

  if (Object.hasOwn(value, "interview_checklist")) {
    validateStringArray(value.interview_checklist, "content.interview_checklist", errors, status === "draft");
  }

  if (Object.hasOwn(value, "recommended_resources")) {
    if (!Array.isArray(value.recommended_resources)) {
      errors["content.recommended_resources"] = "Must be an array of resource objects.";
    } else {
      value.recommended_resources.forEach((resource, index) => {
        const path = `content.recommended_resources[${index}]`;
        if (!isRecord(resource)) {
          errors[path] = "Must be an object.";
          return;
        }
        checkAllowedKeys(resource, ["name", "description", "url", "category"], path, errors);
        if (status === "published" ? !isNonEmptyString(resource.name) : typeof resource.name !== "string") {
          errors[`${path}.name`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
        }
        if (status === "published" ? !isNonEmptyString(resource.description) : typeof resource.description !== "string") {
          errors[`${path}.description`] = status === "published" ? "Must be a non-empty string." : "Must be text.";
        }
        if (Object.hasOwn(resource, "url")) {
          if (typeof resource.url !== "string") {
            errors[`${path}.url`] = "Must be a valid HTTP or HTTPS URL.";
          } else if (status === "published" ? !isValidHttpUrl(resource.url) : (resource.url.trim() && !isValidHttpUrl(resource.url))) {
            errors[`${path}.url`] = "Must be a valid HTTP or HTTPS URL.";
          }
        } else if (status === "published") {
          errors[`${path}.url`] = "Must be a valid HTTP or HTTPS URL.";
        }
        if (Object.hasOwn(resource, "category") && typeof resource.category !== "string") {
          errors[`${path}.category`] = "Must be text when provided.";
        }
      });
    }
  }

  if (Object.hasOwn(value, "career_growth")) {
    const growth = value.career_growth;
    if (!isRecord(growth)) {
      errors["content.career_growth"] = "Must be an object with introduction, paths, and quick advice.";
    } else {
      checkAllowedKeys(growth, ["introduction", "paths", "quick_advice"], "content.career_growth", errors);
      if (Object.hasOwn(growth, "introduction") && (status === "published" ? !isNonEmptyString(growth.introduction) : typeof growth.introduction !== "string")) {
        errors["content.career_growth.introduction"] = status === "published" ? "Must be a non-empty string." : "Must be text.";
      }
      if (Object.hasOwn(growth, "paths")) {
        validateStringArray(growth.paths, "content.career_growth.paths", errors, status === "draft");
      }
      if (Object.hasOwn(growth, "quick_advice") && (status === "published" ? !isNonEmptyString(growth.quick_advice) : typeof growth.quick_advice !== "string")) {
        errors["content.career_growth.quick_advice"] = status === "published" ? "Must be a non-empty string." : "Must be text.";
      }
    }
  }

  if (Object.hasOwn(value, "final_advice") && (status === "published" ? !isNonEmptyString(value.final_advice) : typeof value.final_advice !== "string")) {
    errors["content.final_advice"] = status === "published" ? "A published guide requires final advice." : "Must be text.";
  }

  if (status === "published") {
    const totalSkills = Array.isArray(value.skills_required)
      ? value.skills_required.reduce((count, group) => count + (isRecord(group) ? countNonEmptyStrings(group.skills) : 0), 0)
      : 0;
    if (totalSkills < 3) {
      errors["content.skills_required"] = "Add at least 3 non-empty skills across all groups before publishing.";
    }

    const minimums: Array<{ key: string; count: number; minimum: number; message: string }> = [
      { key: "core_concepts", count: countNonEmptyStrings(value.core_concepts), minimum: 3, message: "Add at least 3 core concepts before publishing." },
      { key: "interview_preparation", count: countNonEmptyStrings(value.interview_preparation), minimum: 3, message: "Add at least 3 interview preparation points before publishing." },
      { key: "resume_preparation", count: countNonEmptyStrings(value.resume_preparation), minimum: 3, message: "Add at least 3 resume preparation points before publishing." },
      { key: "interview_questions", count: countValidQuestions(value.interview_questions), minimum: 5, message: "Add at least 5 valid interview questions before publishing." },
      { key: "learning_roadmap", count: countValidRoadmapStages(value.learning_roadmap), minimum: 3, message: "Add at least 3 learning roadmap stages, each with at least 1 step." },
      { key: "interview_checklist", count: countNonEmptyStrings(value.interview_checklist), minimum: 1, message: "Add at least 1 interview preparation checklist item before publishing." },
      { key: "recommended_resources", count: countValidResources(value.recommended_resources), minimum: 1, message: "Add at least 1 recommended learning resource before publishing." },
    ];

    for (const requirement of minimums) {
      if (requirement.count < requirement.minimum) errors[`content.${requirement.key}`] = requirement.message;
    }

    const practicalWork = isRecord(value.practical_work) ? value.practical_work : null;
    const validProjectCount = countValidProjects(value.practical_projects);
    const validPracticalWorkCount = countValidProjects(practicalWork?.items);
    if (validProjectCount < 2 && validPracticalWorkCount < 2) {
      errors["content.practical_projects"] = "Add at least 2 valid practical projects or practical work items before publishing.";
    }

    const toolContent = value.programming_languages_and_tools;
    const languageCount = isRecord(toolContent)
      ? countNonEmptyStrings(toolContent.languages) + countNonEmptyStrings(toolContent.tools)
      : 0;
    if (languageCount < 1) {
      errors["content.programming_languages_and_tools"] = "Add at least 1 programming language or tool before publishing.";
    }

    const growth = isRecord(value.career_growth) ? value.career_growth : null;
    if (!growth || !isNonEmptyString(growth.introduction) || countNonEmptyStrings(growth.paths) < 1 || !isNonEmptyString(growth.quick_advice)) {
      errors["content.career_growth"] = "Career growth opportunities require an introduction, at least 1 path, and quick advice before publishing.";
      if (growth) {
        if (!isNonEmptyString(growth.introduction)) errors["content.career_growth.introduction"] = "A published guide requires a career growth introduction.";
        if (countNonEmptyStrings(growth.paths) < 1) errors["content.career_growth.paths"] = "Add at least 1 career progression path before publishing.";
        if (!isNonEmptyString(growth.quick_advice)) errors["content.career_growth.quick_advice"] = "A published guide requires career growth quick advice.";
      }
    }

    if (!isNonEmptyString(value.final_advice)) {
      errors["content.final_advice"] = "A published guide requires final advice.";
    }
  }

  return value as CareerGuideContent;
}

export function validateCareerGuide(value: unknown): CareerGuideValidationResult {
  const errors: Record<string, string> = {};
  if (!isRecord(value)) {
    return { isValid: false, errors: { _general: "Career Guide must be an object." } };
  }

  checkAllowedKeys(value, CAREER_GUIDE_KEYS, "", errors);

  if (typeof value.id !== "string" || !UUID_PATTERN.test(value.id)) errors.id = "Must be a valid UUID.";
  if (!isNonEmptyString(value.title)) errors.title = "Must be a non-empty string.";
  if (typeof value.slug !== "string" || !SLUG_PATTERN.test(value.slug)) errors.slug = "Must be a lowercase URL slug.";
  if (value.role_family_id !== null && (typeof value.role_family_id !== "string" || !UUID_PATTERN.test(value.role_family_id))) {
    errors.role_family_id = "Must be a valid Role Family UUID or null.";
  }
  if (typeof value.role_family !== "string" || !SLUG_PATTERN.test(value.role_family)) {
    errors.role_family = "Must be a stable lowercase role-family identifier.";
  }
  if (typeof value.short_description !== "string") errors.short_description = "Must be text.";
  if (value.publication_status !== "draft" && value.publication_status !== "published") {
    errors.publication_status = "Must be draft or published.";
  }
  if (value.content_version !== CAREER_GUIDE_CONTENT_VERSION) {
    errors.content_version = `Unsupported content version; expected ${CAREER_GUIDE_CONTENT_VERSION}.`;
  }
  for (const key of ["meta_title", "meta_description"] as const) {
    if (value[key] !== null && typeof value[key] !== "string") errors[key] = "Must be text or null.";
  }
  for (const key of ["created_at", "updated_at"] as const) {
    if (!isTimestamp(value[key])) errors[key] = "Must be a valid ISO timestamp.";
  }
  if (value.published_at !== null && !isTimestamp(value.published_at)) {
    errors.published_at = "Must be a valid ISO timestamp or null.";
  }

  const status = value.publication_status === "published" ? "published" : "draft";
  const content = validateContent(value.content, status, errors);

  if (status === "published") {
    if (!isNonEmptyString(value.short_description)) {
      errors.short_description = "A published guide requires a non-empty short description.";
    }
    if (!isTimestamp(value.published_at)) {
      errors.published_at = "A published guide requires a valid published_at timestamp.";
    }
  }

  if (Object.keys(errors).length > 0 || !content) return { isValid: false, errors };

  const data = {
    id: value.id as string,
    title: value.title as string,
    slug: value.slug as string,
    role_family_id: value.role_family_id as string | null,
    role_family: value.role_family as string,
    short_description: value.short_description as string,
    content,
    content_version: value.content_version as number,
    publication_status: status,
    meta_title: value.meta_title as string | null,
    meta_description: value.meta_description as string | null,
    created_at: value.created_at as string,
    updated_at: value.updated_at as string,
    published_at: value.published_at as string | null,
  };

  return status === "published"
    ? { isValid: true, data: data as PublishedCareerGuide, errors: {} }
    : { isValid: true, data: data as DraftCareerGuide, errors: {} };
}

/** Add the explicit timestamp required for every Career Guide update. */
export function withCareerGuideUpdatedAt<T extends Record<string, unknown>>(
  changes: T,
  now = new Date(),
): T & { updated_at: string } {
  return { ...changes, updated_at: now.toISOString() };
}
