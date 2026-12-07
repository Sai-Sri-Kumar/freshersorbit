"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { saveCareerGuide } from "@/app/admin/career-guides/actions";
import { CareerGuideMarkdown } from "@/components/career-guide-markdown";
import {
  normalizeCareerGuideContentForSubmission,
  isValidHttpUrl,
  type CareerGuide,
  type CareerGuideContent,
  type CareerGuideProject,
  type CareerGuidePracticalWork,
  type CareerGuideRoleOverview,
  type CareerGuideSkillGroup,
  type CareerGuideInterviewQuestion,
  type CareerGuideRoadmapStage,
  type CareerGuideResource,
} from "@/lib/career-guides";
import type { RoleFamily } from "@/lib/role-families";

type GuideEditorContent = {
  role_overview: CareerGuideRoleOverview;
  skills_required: CareerGuideSkillGroup[];
  skills_required_tip: string;
  programming_languages_and_tools: { languages: string[]; tools: string[] };
  core_concepts: string[];
  practical_projects: CareerGuideProject[];
  practical_projects_tip: string;
  practical_work?: CareerGuidePracticalWork;
  interview_preparation: string[];
  interview_questions: CareerGuideInterviewQuestion[];
  resume_preparation: string[];
  resume_preparation_tip: string;
  learning_roadmap: CareerGuideRoadmapStage[];
  interview_checklist: string[];
  recommended_resources: CareerGuideResource[];
  career_growth: {
    introduction: string;
    paths: string[];
    quick_advice: string;
  };
  final_advice: string;
};

function editableContent(content?: CareerGuideContent): GuideEditorContent {
  return {
    role_overview: {
      introduction: content?.role_overview?.introduction ?? "",
      subsections: (content?.role_overview?.subsections ?? []).map((item) => ({ ...item })),
    },
    skills_required: (content?.skills_required ?? []).map((group) => ({ ...group, skills: [...group.skills] })),
    skills_required_tip: content?.skills_required_tip ?? "",
    programming_languages_and_tools: {
      languages: content?.programming_languages_and_tools?.languages ?? [],
      tools: content?.programming_languages_and_tools?.tools ?? [],
    },
    core_concepts: content?.core_concepts ?? [],
    practical_projects: (content?.practical_projects ?? []).map((item) => ({ ...item, skills: item.skills ?? [] })),
    practical_projects_tip: content?.practical_projects_tip ?? "",
    ...(content?.practical_work
      ? {
          practical_work: {
            ...content.practical_work,
            items: content.practical_work.items.map((item) => ({ ...item })),
          },
        }
      : {}),
    interview_preparation: content?.interview_preparation ?? [],
    interview_questions: (content?.interview_questions ?? []).map((item) => ({ ...item })),
    resume_preparation: content?.resume_preparation ?? [],
    resume_preparation_tip: content?.resume_preparation_tip ?? "",
    learning_roadmap: (content?.learning_roadmap ?? []).map((item) => ({ ...item })),
    interview_checklist: content?.interview_checklist ?? [],
    recommended_resources: (content?.recommended_resources ?? []).map((res) => ({ ...res })),
    career_growth: {
      introduction: content?.career_growth?.introduction ?? "",
      paths: content?.career_growth?.paths ?? [],
      quick_advice: content?.career_growth?.quick_advice ?? "",
    },
    final_advice: content?.final_advice ?? "",
  };
}

function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-charcoal">{label}</span>
      {children}
      {hint && <span className="block text-xs leading-5 text-charcoal-muted">{hint}</span>}
      {error && <span className="block text-xs font-medium text-terracotta">{error}</span>}
    </label>
  );
}

const inputClass = "w-full rounded-md border border-sand bg-white px-3 py-2.5 text-sm text-charcoal outline-none focus:border-forest focus:ring-2 focus:ring-forest/15";
const textareaClass = `${inputClass} min-h-28 resize-y leading-6`;

function moveListItem<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-sand bg-white p-4 sm:p-6">
      <div>
        <h2 className="font-serif text-xl font-medium text-forest">{title}</h2>
        {description && <p className="mt-1 text-sm text-charcoal-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function TextListEditor({
  label,
  items,
  onChange,
  hint,
  allowReorder = false,
  addItemLabel = "Add item",
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  hint?: string;
  allowReorder?: boolean;
  addItemLabel?: string;
}) {
  const move = (from: number, to: number) => {
    onChange(moveListItem(items, from, to));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-charcoal">{label}</h3>
          {hint && <p className="mt-1 text-xs text-charcoal-muted">{hint}</p>}
        </div>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="shrink-0 rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
        >
          {addItemLabel}
        </button>
      </div>
      {items.length === 0 && <p className="text-xs text-charcoal-muted">No items added.</p>}
      {items.map((item, index) => (
        <div key={`${label}-${index}`} className="flex items-center gap-2">
          {allowReorder && (
            <div className="flex shrink-0 flex-col gap-0.5">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
                aria-label={`Move ${label} item ${index + 1} up`}
                className="rounded border border-sand px-1.5 py-0.5 text-[10px] text-charcoal hover:bg-sand-light disabled:opacity-30"
              >
                ▲
              </button>
              <button
                type="button"
                disabled={index === items.length - 1}
                onClick={() => move(index, index + 1)}
                aria-label={`Move ${label} item ${index + 1} down`}
                className="rounded border border-sand px-1.5 py-0.5 text-[10px] text-charcoal hover:bg-sand-light disabled:opacity-30"
              >
                ▼
              </button>
            </div>
          )}
          <input
            className={inputClass}
            aria-label={`${label} item ${index + 1}`}
            value={item}
            onChange={(event) =>
              onChange(items.map((current, itemIndex) => (itemIndex === index ? event.target.value : current)))
            }
          />
          <button
            type="button"
            aria-label={`Remove ${label} item ${index + 1}`}
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
            className="shrink-0 rounded-md border border-sand px-3 py-2 text-sm text-charcoal-muted hover:border-terracotta hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}

function CareerGuidePreview({
  title,
  shortDescription,
  content,
}: {
  title: string;
  shortDescription: string;
  content: GuideEditorContent;
}) {
  const textSection = (heading: string, items: string[], tip?: string) =>
    (items.length > 0 || Boolean(tip?.trim())) && (
      <section className="space-y-2">
        <h3 className="font-semibold text-forest">{heading}</h3>
        {items.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
            {items.map((item, index) => (
              <li key={`${heading}-${index}`}>{item}</li>
            ))}
          </ul>
        )}
        {tip?.trim() && (
          <div className="rounded-md border border-sage/60 bg-sage-light/40 p-3 text-xs leading-5 text-forest">
            <strong>Tip:</strong> {tip.trim()}
          </div>
        )}
      </section>
    );

  return (
    <article className="space-y-6 rounded-xl border border-sand bg-white p-5 sm:p-8">
      <header className="border-b border-sand pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
          Career Guide Preview · Admin only
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-forest">{title || "Untitled Career Guide"}</h1>
        <p className="mt-2 max-w-3xl leading-6 text-charcoal-muted">{shortDescription || "No short description yet."}</p>
      </header>

      {/* 1. Role Overview */}
      {((content.role_overview.introduction ?? "").trim() || content.role_overview.subsections.length > 0) && (
        <section className="space-y-2">
          <h2 className="font-serif text-2xl text-forest">1. Role Overview</h2>
          {(content.role_overview.introduction ?? "").trim() ? (
            <CareerGuideMarkdown className="text-sm leading-7 text-charcoal">
              {content.role_overview.introduction ?? ""}
            </CareerGuideMarkdown>
          ) : null}
          {content.role_overview.subsections.map((subsection, index) => (
            <div key={`overview-${index}`} className="space-y-1">
              {subsection.title.trim() ? <h3 className="font-semibold text-charcoal">{subsection.title}</h3> : null}
              {subsection.description.trim() ? (
                <CareerGuideMarkdown className="text-sm leading-7 text-charcoal">
                  {subsection.description}
                </CareerGuideMarkdown>
              ) : null}
            </div>
          ))}
        </section>
      )}

      {/* 2. Skills You Need to Learn */}
      {(content.skills_required.length > 0 || content.skills_required_tip.trim()) && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl text-forest">2. Skills You Need to Learn</h2>
          {content.skills_required.map((group, groupIndex) => (
            <div key={`skills-${groupIndex}`} className="space-y-2">
              {group.category.trim() ? <h3 className="font-semibold text-charcoal">{group.category}</h3> : null}
              <div className="flex flex-wrap gap-2">
                {group.skills.filter((skill) => skill.trim()).map((skill, skillIndex) => (
                  <span key={`skill-${groupIndex}-${skillIndex}`} className="rounded-full border border-sand px-3 py-1 text-sm">
                    <CareerGuideMarkdown inline>{skill}</CareerGuideMarkdown>
                  </span>
                ))}
              </div>
            </div>
          ))}
          {content.skills_required_tip.trim() ? (
            <CareerGuideMarkdown className="text-sm leading-7 text-charcoal">{content.skills_required_tip}</CareerGuideMarkdown>
          ) : null}
        </section>
      )}

      {/* Programming Languages and Tools */}
      {(content.programming_languages_and_tools.languages.length > 0 ||
        content.programming_languages_and_tools.tools.length > 0) && (
        <section className="space-y-2">
          <h3 className="font-semibold text-forest">Programming Languages and Tools</h3>
          <p className="text-sm leading-6">
            <strong>Languages:</strong> {content.programming_languages_and_tools.languages.join(", ") || "—"}
          </p>
          <p className="text-sm leading-6">
            <strong>Tools:</strong> {content.programming_languages_and_tools.tools.join(", ") || "—"}
          </p>
        </section>
      )}

      {/* Core Concepts */}
      {textSection("Core Concepts", content.core_concepts)}

      {/* 3. Practical Projects to Build */}
      {(content.practical_projects.length > 0 || Boolean(content.practical_projects_tip.trim())) && (
        <section className="space-y-3">
          <h3 className="font-semibold text-forest">3. Practical Projects to Build</h3>
          {content.practical_projects.map((project, index) => (
            <div key={`project-${index}`} className="border-l-2 border-sage pl-4">
              <h4 className="font-semibold">{project.title || "Untitled project"}</h4>
              <p className="whitespace-pre-line text-sm leading-6">{project.description}</p>
              {project.skills?.length ? (
                <p className="mt-1 text-xs text-charcoal-muted">Skills: {project.skills.join(", ")}</p>
              ) : null}
            </div>
          ))}
          {content.practical_projects_tip.trim() && (
            <div className="rounded-md border border-sage/60 bg-sage-light/40 p-3 text-xs leading-5 text-forest">
              <strong>Tip:</strong> {content.practical_projects_tip.trim()}
            </div>
          )}
        </section>
      )}

      {/* 4. Interview Preparation */}
      {textSection("4. Interview Preparation", content.interview_preparation)}

      {content.interview_questions.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-semibold text-forest">Common Interview Questions</h3>
          {content.interview_questions.map((item, index) => (
            <div key={`question-${index}`}>
              <p className="font-medium">{item.question || "Question not written yet"}</p>
              {item.answer_outline && (
                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-charcoal-muted">{item.answer_outline}</p>
              )}
            </div>
          ))}
        </section>
      )}

      {/* 5. Resume Preparation */}
      {textSection("5. Resume Preparation", content.resume_preparation, content.resume_preparation_tip)}

      {/* 6. Learning Roadmap */}
      {content.learning_roadmap.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-semibold text-forest">6. Learning Roadmap</h3>
          {content.learning_roadmap.map((stage, index) => (
            <div key={`stage-${index}`} className="border-l-2 border-sage pl-4">
              <h4 className="font-semibold">{stage.stage || `Stage ${index + 1}`}</h4>
              {stage.outcome && <p className="text-sm text-charcoal-muted">{stage.outcome}</p>}
              <ul className="mt-1 list-disc pl-5 text-sm leading-6">
                {stage.steps.map((step, stepIndex) => (
                  <li key={stepIndex}>{step}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* 7. How to Prepare for Interviews (Checklist) */}
      {content.interview_checklist.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-semibold text-forest">7. How to Prepare for Interviews (Interactive Checklist)</h3>
          <ul className="space-y-2">
            {content.interview_checklist.map((item, index) => (
              <li key={`checklist-${index}`} className="flex items-center gap-2 text-sm">
                <input type="checkbox" disabled className="rounded border-sand" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 8. Recommended Learning Resources */}
      {content.recommended_resources.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-semibold text-forest">8. Recommended Learning Resources</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {content.recommended_resources.map((res, index) => (
              <div key={`res-${index}`} className="rounded-lg border border-sand p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-forest">{res.name}</h4>
                  {res.category && (
                    <span className="rounded bg-sand-light px-2 py-0.5 text-xs text-charcoal-muted">
                      {res.category}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-charcoal-muted">{res.description}</p>
                {res.url && (
                  <p className="mt-1 truncate text-xs text-forest underline">{res.url}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. Career Growth Opportunities */}
      {(content.career_growth.introduction.trim() ||
        content.career_growth.paths.length > 0 ||
        content.career_growth.quick_advice.trim()) && (
        <section className="space-y-3">
          <h3 className="font-semibold text-forest">9. Career Growth Opportunities</h3>
          {content.career_growth.introduction.trim() && (
            <p className="text-sm leading-6 text-charcoal">{content.career_growth.introduction}</p>
          )}
          {content.career_growth.paths.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
              {content.career_growth.paths.map((p, i) => (
                <li key={`path-${i}`}>{p}</li>
              ))}
            </ul>
          )}
          {content.career_growth.quick_advice.trim() && (
            <div className="rounded-md border border-sand bg-ivory/60 p-3 text-xs leading-5 text-charcoal">
              <strong>Quick Advice:</strong> {content.career_growth.quick_advice}
            </div>
          )}
        </section>
      )}

      {/* 10. Final Advice */}
      {content.final_advice.trim() && (
        <section className="space-y-2">
          <h3 className="font-semibold text-forest">10. Final Advice</h3>
          <p className="whitespace-pre-line text-sm leading-7 text-charcoal">{content.final_advice}</p>
        </section>
      )}
    </article>
  );
}

export function AdminCareerGuideForm({
  mode,
  initialGuide,
  roleFamilies,
  roleFamiliesError = null,
}: {
  mode: "create" | "edit";
  initialGuide?: CareerGuide;
  roleFamilies: RoleFamily[];
  roleFamiliesError?: string | null;
}) {
  const router = useRouter();
  const [content, setContent] = useState<GuideEditorContent>(() => editableContent(initialGuide?.content));
  const [metadata, setMetadata] = useState({
    title: initialGuide?.title ?? "",
    slug: initialGuide?.slug ?? "",
    role_family_id: initialGuide?.role_family_id ?? "",
    short_description: initialGuide?.short_description ?? "",
    meta_title: initialGuide?.meta_title ?? "",
    meta_description: initialGuide?.meta_description ?? "",
    publication_status: initialGuide?.publication_status ?? "draft",
  });
  const [preview, setPreview] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const previewContent = normalizeCareerGuideContentForSubmission(content) as GuideEditorContent;
  const currentFamilyId = initialGuide?.role_family_id ?? null;
  const activeRoleFamilies = roleFamilies.filter((family) => family.is_active);
  const currentFamily = roleFamilies.find((family) => family.id === currentFamilyId) ?? null;
  const selectableRoleFamilies = roleFamilies.filter((family) =>
    family.is_active || (mode === "edit" && family.id === currentFamilyId),
  );
  const roleFamilyResolved = mode === "create"
    ? Boolean(roleFamilies.find((family) => family.id === metadata.role_family_id && family.is_active))
    : Boolean(currentFamily && roleFamilies.find((family) => family.id === metadata.role_family_id));

  const updateList = (
    key: "core_concepts" | "interview_preparation" | "resume_preparation",
    items: string[],
  ) => setContent((previous) => ({ ...previous, [key]: items }));

  const moveResource = (from: number, to: number) => {
    if (to < 0 || to >= content.recommended_resources.length) return;
    const next = [...content.recommended_resources];
    const [res] = next.splice(from, 1);
    next.splice(to, 0, res);
    setContent((prev) => ({ ...prev, recommended_resources: next }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setFieldErrors({});

    const selectedFamily = roleFamilies.find((family) => family.id === metadata.role_family_id);
    const unchangedInactiveAssignment = mode === "edit"
      && metadata.role_family_id === currentFamilyId
      && selectedFamily?.is_active === false;
    if (!selectedFamily || (!selectedFamily.is_active && !unchangedInactiveAssignment)) {
      setPending(false);
      setError(roleFamiliesError
        ? "Role Family information could not be verified. Retry after the registry loads."
        : "Select an available active Role Family before saving.");
      setFieldErrors({ role_family_id: "A valid Role Family assignment is required." });
      return;
    }

    // Client-side pre-validation for resource URLs if any invalid URLs are present
    const invalidResourceIdx = content.recommended_resources.findIndex(
      (res) => res.url.trim().length > 0 && !isValidHttpUrl(res.url),
    );
    if (invalidResourceIdx !== -1) {
      setPending(false);
      setError("Please correct invalid resource URLs before saving. URLs must start with http:// or https://.");
      setFieldErrors({
        [`content.recommended_resources[${invalidResourceIdx}].url`]: "Must be a valid HTTP or HTTPS URL.",
      });
      return;
    }

    const formData = new FormData(event.currentTarget);
    formData.set("content", JSON.stringify(normalizeCareerGuideContentForSubmission(content)));
    try {
      const result = await saveCareerGuide(formData);
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.push("/admin/career-guides?saved=1");
      router.refresh();
    } catch {
      setError("The guide could not be saved. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-sand pb-5 sm:flex-row sm:items-end">
        <div>
          <Link href="/admin/career-guides" className="text-xs font-semibold text-forest hover:underline">
            ← Career Guides
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-medium text-forest">
            {mode === "create" ? "Create Career Guide" : "Edit Career Guide"}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Save a draft while content is in progress, or publish once all 10 sections are ready.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPreview(false)}
            aria-pressed={!preview}
            className={`rounded-md border px-3 py-2 text-sm font-semibold ${
              !preview ? "border-forest bg-forest text-white" : "border-sand bg-white text-charcoal"
            }`}
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => setPreview(true)}
            aria-pressed={preview}
            className={`rounded-md border px-3 py-2 text-sm font-semibold ${
              preview ? "border-forest bg-forest text-white" : "border-sand bg-white text-charcoal"
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      {preview ? (
        <CareerGuidePreview
          title={metadata.title}
          shortDescription={metadata.short_description}
          content={previewContent}
        />
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {initialGuide && <input type="hidden" name="id" value={initialGuide.id} />}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-terracotta/30 bg-terracotta-soft p-4 text-sm text-terracotta-dark"
            >
              <p className="font-semibold">{error}</p>
              {Object.keys(fieldErrors).length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {Object.entries(fieldErrors).map(([field, message]) => (
                    <li key={field}>
                      <strong>{field}:</strong> {message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Section 0: Guide Details & Metadata */}
          <Section
            title="Guide details"
            description="These fields identify the guide and provide its listing and metadata text."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title">
                <input
                  className={inputClass}
                  name="title"
                  required
                  value={metadata.title}
                  onChange={(event) => setMetadata((previous) => ({ ...previous, title: event.target.value }))}
                />
              </Field>
              <Field label="Slug" hint="Lowercase words separated by hyphens.">
                <input
                  className={inputClass}
                  name="slug"
                  required
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  value={metadata.slug}
                  onChange={(event) => setMetadata((previous) => ({ ...previous, slug: event.target.value }))}
                />
              </Field>
              <Field
                label="Role Family"
                hint={mode === "edit" && currentFamily && !currentFamily.is_active
                  ? "This family is inactive. The existing assignment may remain, or choose an active family."
                  : "Choose the canonical family for this guide."}
                error={fieldErrors.role_family_id}
              >
                <select
                  className={inputClass}
                  name="role_family_id"
                  required
                  value={metadata.role_family_id}
                  disabled={roleFamiliesError !== null && !currentFamily}
                  onChange={(event) => setMetadata((previous) => ({ ...previous, role_family_id: event.target.value }))}
                >
                  <option value="" disabled>Select a Role Family</option>
                  {mode === "edit" && metadata.role_family_id && !currentFamily && (
                    <option value={metadata.role_family_id} disabled>
                      Unavailable existing family ({metadata.role_family_id})
                    </option>
                  )}
                  {selectableRoleFamilies.map((family) => (
                    <option key={family.id} value={family.id}>
                      {family.name}{family.industry ? ` · ${family.industry}` : ""}{!family.is_active ? " · Inactive (current assignment)" : ""}
                    </option>
                  ))}
                </select>
                {mode === "create" && activeRoleFamilies.length === 0 && (
                  <span className="block text-xs font-medium text-terracotta">
                    {roleFamiliesError
                      ? "Role Families could not be loaded. Retry after the registry is available."
                      : "No active Role Families are available. Create or activate a family before creating a guide."}
                  </span>
                )}
                {mode === "edit" && !currentFamily && (
                  <span className="block text-xs font-medium text-terracotta">
                    {roleFamiliesError
                      ? "Role Family information could not be loaded. Retry after the registry is available."
                      : "The guide’s current Role Family could not be resolved. Saving is disabled until it is available."}
                  </span>
                )}
              </Field>
              <Field label="Short description">
                <textarea
                  className={textareaClass}
                  name="short_description"
                  value={metadata.short_description}
                  onChange={(event) =>
                    setMetadata((previous) => ({ ...previous, short_description: event.target.value }))
                  }
                />
              </Field>
              <Field label="Meta title (optional)">
                <input
                  className={inputClass}
                  name="meta_title"
                  value={metadata.meta_title}
                  onChange={(event) => setMetadata((previous) => ({ ...previous, meta_title: event.target.value }))}
                />
              </Field>
              <Field label="Meta description (optional)">
                <textarea
                  className={textareaClass}
                  name="meta_description"
                  value={metadata.meta_description}
                  onChange={(event) =>
                    setMetadata((previous) => ({ ...previous, meta_description: event.target.value }))
                  }
                />
              </Field>
              <Field label="Publication status">
                <select
                  className={inputClass}
                  name="publication_status"
                  value={metadata.publication_status}
                  onChange={(event) =>
                    setMetadata((previous) => ({
                      ...previous,
                      publication_status: event.target.value as "draft" | "published",
                    }))
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </Field>
            </div>
          </Section>

          {/* Section 1: Role Overview */}
          <Section title="1. Role Overview">
            <Field label="Introduction (optional)">
              <textarea
                className={`${textareaClass} min-h-24`}
                value={content.role_overview.introduction ?? ""}
                onChange={(event) => setContent((previous) => ({
                  ...previous,
                  role_overview: { ...previous.role_overview, introduction: event.target.value },
                }))}
                placeholder="A short introduction to this role. Markdown is supported."
              />
            </Field>
            <div className="space-y-4">
              {content.role_overview.subsections.map((subsection, index) => (
                <div key={`role-overview-subsection-${index}`} className="space-y-3 rounded-lg border border-sand p-3">
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => setContent((previous) => ({
                        ...previous,
                        role_overview: {
                          ...previous.role_overview,
                          subsections: moveListItem(previous.role_overview.subsections, index, index - 1),
                        },
                      }))}
                      aria-label={`Move subsection ${index + 1} up`}
                      className="rounded-md border border-sand px-3 py-2 text-sm text-charcoal hover:bg-sand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      disabled={index === content.role_overview.subsections.length - 1}
                      onClick={() => setContent((previous) => ({
                        ...previous,
                        role_overview: {
                          ...previous.role_overview,
                          subsections: moveListItem(previous.role_overview.subsections, index, index + 1),
                        },
                      }))}
                      aria-label={`Move subsection ${index + 1} down`}
                      className="rounded-md border border-sand px-3 py-2 text-sm text-charcoal hover:bg-sand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Move down
                    </button>
                  </div>
                  <Field label={`Subsection ${index + 1} title`} error={fieldErrors[`content.role_overview.subsections[${index}].title`]}>
                    <input
                      className={inputClass}
                      value={subsection.title}
                      onChange={(event) => setContent((previous) => ({
                        ...previous,
                        role_overview: {
                          ...previous.role_overview,
                          subsections: previous.role_overview.subsections.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, title: event.target.value } : item),
                        },
                      }))}
                    />
                  </Field>
                  <Field label="Description (Markdown supported)" error={fieldErrors[`content.role_overview.subsections[${index}].description`]}>
                    <textarea
                      className={`${textareaClass} min-h-32`}
                      value={subsection.description}
                      onChange={(event) => setContent((previous) => ({
                        ...previous,
                        role_overview: {
                          ...previous.role_overview,
                          subsections: previous.role_overview.subsections.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, description: event.target.value } : item),
                        },
                      }))}
                    />
                  </Field>
                  <button
                    type="button"
                    aria-label={`Delete subsection ${index + 1}`}
                    onClick={() => {
                      if (!window.confirm("Delete this subsection? The change is saved only when you save the guide.")) return;
                      setContent((previous) => ({
                        ...previous,
                        role_overview: {
                          ...previous.role_overview,
                          subsections: previous.role_overview.subsections.filter((_, itemIndex) => itemIndex !== index),
                        },
                      }));
                    }}
                    className="rounded-md border border-sand px-3 py-2 text-sm text-charcoal-muted hover:border-terracotta hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    Remove subsection
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setContent((previous) => ({
                  ...previous,
                  role_overview: {
                    ...previous.role_overview,
                    subsections: [...previous.role_overview.subsections, { title: "", description: "" }],
                  },
                }))}
                className="rounded-md border border-sand px-3 py-2 text-sm font-semibold text-forest hover:bg-sand-light"
              >
                Add subsection
              </button>
            </div>
          </Section>

          {/* Section 2: Skills You Need to Learn & Optional Tip */}
          <Section title="2. Skills You Need to Learn">
            <div className="space-y-4">
              {content.skills_required.map((group, groupIndex) => (
                <div key={`skill-group-${groupIndex}`} className="space-y-3 rounded-lg border border-sand p-3">
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={groupIndex === 0}
                      onClick={() => setContent((previous) => ({
                        ...previous,
                        skills_required: moveListItem(previous.skills_required, groupIndex, groupIndex - 1),
                      }))}
                      aria-label={`Move skill category ${groupIndex + 1} up`}
                      className="rounded-md border border-sand px-3 py-2 text-sm text-charcoal hover:bg-sand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      disabled={groupIndex === content.skills_required.length - 1}
                      onClick={() => setContent((previous) => ({
                        ...previous,
                        skills_required: moveListItem(previous.skills_required, groupIndex, groupIndex + 1),
                      }))}
                      aria-label={`Move skill category ${groupIndex + 1} down`}
                      className="rounded-md border border-sand px-3 py-2 text-sm text-charcoal hover:bg-sand-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Move down
                    </button>
                  </div>
                  <Field
                    label={`Category ${groupIndex + 1}`}
                    error={fieldErrors[`content.skills_required[${groupIndex}].category`]}
                  >
                    <input
                      className={inputClass}
                      value={group.category}
                      onChange={(event) => setContent((previous) => ({
                        ...previous,
                        skills_required: previous.skills_required.map((item, index) =>
                          index === groupIndex ? { ...item, category: event.target.value } : item),
                      }))}
                      placeholder="Enter a custom skill category"
                    />
                  </Field>
                  <TextListEditor
                    label="Skills"
                    items={group.skills}
                    allowReorder
                    addItemLabel="Add skill"
                    hint="Each skill remains in this category and saves in its current order."
                    onChange={(skills) => setContent((previous) => ({
                      ...previous,
                      skills_required: previous.skills_required.map((item, index) =>
                        index === groupIndex ? { ...item, skills } : item),
                    }))}
                  />
                  {fieldErrors[`content.skills_required[${groupIndex}].skills`]
                    ? <p role="alert" className="text-xs font-medium text-terracotta">{fieldErrors[`content.skills_required[${groupIndex}].skills`]}</p>
                    : null}
                  <button
                    type="button"
                    aria-label={`Delete skill category ${groupIndex + 1}`}
                    onClick={() => {
                      if (!window.confirm("Delete this skill category and all its skills? The change is saved only when you save the guide.")) return;
                      setContent((previous) => ({
                        ...previous,
                        skills_required: previous.skills_required.filter((_, index) => index !== groupIndex),
                      }));
                    }}
                    className="rounded-md border border-sand px-3 py-2 text-sm text-charcoal-muted hover:border-terracotta hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    Remove group
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setContent((previous) => ({
                  ...previous,
                  skills_required: [...previous.skills_required, { category: "", skills: [] }],
                }))}
                className="rounded-md border border-sand px-3 py-2 text-sm font-semibold text-forest hover:bg-sand-light"
              >
                Add skill group
              </button>
              {fieldErrors["content.skills_required"]
                ? <p role="alert" className="text-xs font-medium text-terracotta">{fieldErrors["content.skills_required"]}</p>
                : null}
            </div>
            <Field label="Skills tip (optional)" hint="Short piece of additional advice on learning these skills.">
              <textarea
                className={`${textareaClass} min-h-20`}
                value={content.skills_required_tip}
                onChange={(event) =>
                  setContent((previous) => ({ ...previous, skills_required_tip: event.target.value }))
                }
                placeholder="e.g. Focus on foundational test design patterns before picking up automation tools."
              />
            </Field>
          </Section>

          {/* Programming Languages and Tools */}
          <Section title="Programming Languages and Tools">
            <div className="grid gap-5 md:grid-cols-2">
              <TextListEditor
                label="Languages"
                items={content.programming_languages_and_tools.languages}
                onChange={(items) =>
                  setContent((previous) => ({
                    ...previous,
                    programming_languages_and_tools: {
                      ...previous.programming_languages_and_tools,
                      languages: items,
                    },
                  }))
                }
              />
              <TextListEditor
                label="Tools"
                items={content.programming_languages_and_tools.tools}
                onChange={(items) =>
                  setContent((previous) => ({
                    ...previous,
                    programming_languages_and_tools: {
                      ...previous.programming_languages_and_tools,
                      tools: items,
                    },
                  }))
                }
              />
            </div>
          </Section>

          {/* Core Concepts */}
          <Section title="Core Concepts">
            <TextListEditor
              label="Core concepts"
              items={content.core_concepts}
              onChange={(items) => updateList("core_concepts", items)}
            />
          </Section>

          {/* Section 3: Practical Projects to Build & Optional Tip */}
          <Section
            title="3. Practical Projects to Build"
            description="Add projects with a title, description and optional skills list."
          >
            <button
              type="button"
              onClick={() =>
                setContent((previous) => ({
                  ...previous,
                  practical_projects: [
                    ...previous.practical_projects,
                    { title: "", description: "", skills: [] },
                  ],
                }))
              }
              className="rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light"
            >
              Add project
            </button>
            {content.practical_projects.map((project, index) => (
              <div
                key={`project-${index}`}
                className="space-y-3 rounded-lg border border-sand-light bg-ivory/60 p-4"
              >
                <div className="flex justify-between gap-3">
                  <h3 className="font-semibold text-charcoal">Project {index + 1}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((previous) => ({
                        ...previous,
                        practical_projects: previous.practical_projects.filter((_, itemIndex) => itemIndex !== index),
                      }))
                    }
                    className="text-xs font-semibold text-terracotta"
                  >
                    Remove
                  </button>
                </div>
                <Field label="Project title">
                  <input
                    className={inputClass}
                    value={project.title}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        practical_projects: previous.practical_projects.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, title: event.target.value } : item,
                        ),
                      }))
                    }
                  />
                </Field>
                <Field label="Project description">
                  <textarea
                    className={textareaClass}
                    value={project.description}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        practical_projects: previous.practical_projects.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, description: event.target.value } : item,
                        ),
                      }))
                    }
                  />
                </Field>
                <TextListEditor
                  label="Project skills"
                  items={project.skills ?? []}
                  onChange={(items) =>
                    setContent((previous) => ({
                      ...previous,
                      practical_projects: previous.practical_projects.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, skills: items } : item,
                      ),
                    }))
                  }
                />
              </div>
            ))}
            <Field
              label="Practical projects tip (optional)"
              hint="Short piece of advice for showcasing these projects."
            >
              <textarea
                className={`${textareaClass} min-h-20`}
                value={content.practical_projects_tip}
                onChange={(event) =>
                  setContent((previous) => ({ ...previous, practical_projects_tip: event.target.value }))
                }
                placeholder="e.g. Include a clear README with architecture diagrams and sample test runs."
              />
            </Field>
          </Section>

          {/* Optional Practical Work */}
          <Section
            title="Practical Work (optional)"
            description="Add role-specific work such as case studies, assignments, simulations or campaign projects."
          >
            {content.practical_work ? (
              <div className="space-y-4">
                <Field
                  label="Section heading"
                  hint="Choose a heading that fits this role, such as Case Studies or Practical Assignments."
                  error={fieldErrors["content.practical_work.title"]}
                >
                  <input
                    className={inputClass}
                    value={content.practical_work.title}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        practical_work: previous.practical_work
                          ? { ...previous.practical_work, title: event.target.value }
                          : undefined,
                      }))
                    }
                  />
                </Field>
                <Field
                  label="Section description (optional)"
                  error={fieldErrors["content.practical_work.description"]}
                >
                  <textarea
                    className={textareaClass}
                    value={content.practical_work.description ?? ""}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        practical_work: previous.practical_work
                          ? { ...previous.practical_work, description: event.target.value }
                          : undefined,
                      }))
                    }
                  />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-charcoal">Practical work items</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((previous) => ({
                        ...previous,
                        practical_work: previous.practical_work
                          ? {
                              ...previous.practical_work,
                              items: [...previous.practical_work.items, { title: "", description: "" }],
                            }
                          : undefined,
                      }))
                    }
                    className="rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light"
                  >
                    Add practical work item
                  </button>
                </div>
                {content.practical_work.items.length === 0 && (
                  <p className="text-xs text-charcoal-muted">No practical work items added.</p>
                )}
                {content.practical_work.items.map((item, index) => (
                  <div
                    key={`practical-work-${index}`}
                    className="space-y-3 rounded-lg border border-sand-light bg-ivory/60 p-4"
                  >
                    <div className="flex justify-between gap-3">
                      <h4 className="font-semibold text-charcoal">Item {index + 1}</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContent((previous) => ({
                            ...previous,
                            practical_work: previous.practical_work
                              ? {
                                  ...previous.practical_work,
                                  items: previous.practical_work.items.filter((_, itemIndex) => itemIndex !== index),
                                }
                              : undefined,
                          }))
                        }
                        className="text-xs font-semibold text-terracotta"
                      >
                        Remove item
                      </button>
                    </div>
                    <Field
                      label="Item title"
                      error={fieldErrors[`content.practical_work.items[${index}].title`]}
                    >
                      <input
                        className={inputClass}
                        value={item.title}
                        onChange={(event) =>
                          setContent((previous) => ({
                            ...previous,
                            practical_work: previous.practical_work
                              ? {
                                  ...previous.practical_work,
                                  items: previous.practical_work.items.map((workItem, itemIndex) =>
                                    itemIndex === index ? { ...workItem, title: event.target.value } : workItem,
                                  ),
                                }
                              : undefined,
                          }))
                        }
                      />
                    </Field>
                    <Field
                      label="Item description"
                      error={fieldErrors[`content.practical_work.items[${index}].description`]}
                    >
                      <textarea
                        className={textareaClass}
                        value={item.description}
                        onChange={(event) =>
                          setContent((previous) => ({
                            ...previous,
                            practical_work: previous.practical_work
                              ? {
                                  ...previous.practical_work,
                                  items: previous.practical_work.items.map((workItem, itemIndex) =>
                                    itemIndex === index ? { ...workItem, description: event.target.value } : workItem,
                                  ),
                                }
                              : undefined,
                          }))
                        }
                      />
                    </Field>
                    <TextListEditor
                      label="Item skills (optional)"
                      items={item.skills ?? []}
                      addItemLabel="Add skill"
                      onChange={(skills) =>
                        setContent((previous) => ({
                          ...previous,
                          practical_work: previous.practical_work
                            ? {
                                ...previous.practical_work,
                                items: previous.practical_work.items.map((workItem, itemIndex) =>
                                  itemIndex === index ? { ...workItem, skills } : workItem,
                                ),
                              }
                            : undefined,
                        }))
                      }
                    />
                  </div>
                ))}
                {fieldErrors["content.practical_work.items"] && (
                  <p role="alert" className="text-xs font-medium text-terracotta">
                    {fieldErrors["content.practical_work.items"]}
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setContent((previous) => ({
                    ...previous,
                    practical_work: { title: "Practical Work", items: [] },
                  }))
                }
                className="rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light"
              >
                Add Practical Work section
              </button>
            )}
          </Section>

          {/* Section 4: Interview Preparation */}
          <Section title="4. Interview Preparation">
            <TextListEditor
              label="Preparation points"
              items={content.interview_preparation}
              onChange={(items) => updateList("interview_preparation", items)}
            />
          </Section>

          {/* Common Interview Questions */}
          <Section
            title="Common Interview Questions"
            description="Answer outlines are optional in the stored schema."
          >
            <button
              type="button"
              onClick={() =>
                setContent((previous) => ({
                  ...previous,
                  interview_questions: [...previous.interview_questions, { question: "" }],
                }))
              }
              className="rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light"
            >
              Add question
            </button>
            {content.interview_questions.map((item, index) => (
              <div
                key={`question-${index}`}
                className="space-y-3 rounded-lg border border-sand-light bg-ivory/60 p-4"
              >
                <div className="flex justify-between gap-3">
                  <h3 className="font-semibold">Question {index + 1}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((previous) => ({
                        ...previous,
                        interview_questions: previous.interview_questions.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      }))
                    }
                    className="text-xs font-semibold text-terracotta"
                  >
                    Remove
                  </button>
                </div>
                <Field label="Question">
                  <textarea
                    className={textareaClass}
                    value={item.question}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        interview_questions: previous.interview_questions.map((question, itemIndex) =>
                          itemIndex === index ? { ...question, question: event.target.value } : question,
                        ),
                      }))
                    }
                  />
                </Field>
                <Field label="Answer outline (optional)">
                  <textarea
                    className={textareaClass}
                    value={item.answer_outline ?? ""}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        interview_questions: previous.interview_questions.map((question, itemIndex) =>
                          itemIndex === index ? { ...question, answer_outline: event.target.value } : question,
                        ),
                      }))
                    }
                  />
                </Field>
              </div>
            ))}
          </Section>

          {/* Section 5: Resume Preparation & Optional Tip */}
          <Section title="5. Resume Preparation">
            <TextListEditor
              label="Resume preparation points"
              items={content.resume_preparation}
              onChange={(items) => updateList("resume_preparation", items)}
            />
            <Field
              label="Resume preparation tip (optional)"
              hint="Short piece of advice for refining resume bullet points."
            >
              <textarea
                className={`${textareaClass} min-h-20`}
                value={content.resume_preparation_tip}
                onChange={(event) =>
                  setContent((previous) => ({ ...previous, resume_preparation_tip: event.target.value }))
                }
                placeholder="e.g. Quantify defect detection impact and highlight automation pipeline contributions."
              />
            </Field>
          </Section>

          {/* Section 6: Learning Roadmap */}
          <Section
            title="6. Learning Roadmap"
            description="Each roadmap stage requires a steps array; stages and step text can be completed while the guide remains a draft."
          >
            <button
              type="button"
              onClick={() =>
                setContent((previous) => ({
                  ...previous,
                  learning_roadmap: [...previous.learning_roadmap, { stage: "", steps: [] }],
                }))
              }
              className="rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light"
            >
              Add stage
            </button>
            {content.learning_roadmap.map((stage, index) => (
              <div
                key={`stage-${index}`}
                className="space-y-3 rounded-lg border border-sand-light bg-ivory/60 p-4"
              >
                <div className="flex justify-between gap-3">
                  <h3 className="font-semibold">Stage {index + 1}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((previous) => ({
                        ...previous,
                        learning_roadmap: previous.learning_roadmap.filter((_, itemIndex) => itemIndex !== index),
                      }))
                    }
                    className="text-xs font-semibold text-terracotta"
                  >
                    Remove
                  </button>
                </div>
                <Field label="Stage">
                  <input
                    className={inputClass}
                    value={stage.stage}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        learning_roadmap: previous.learning_roadmap.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, stage: event.target.value } : item,
                        ),
                      }))
                    }
                  />
                </Field>
                <Field label="Outcome (optional)">
                  <input
                    className={inputClass}
                    value={stage.outcome ?? ""}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        learning_roadmap: previous.learning_roadmap.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, outcome: event.target.value } : item,
                        ),
                      }))
                    }
                  />
                </Field>
                <TextListEditor
                  label="Steps"
                  items={stage.steps}
                  onChange={(items) =>
                    setContent((previous) => ({
                      ...previous,
                      learning_roadmap: previous.learning_roadmap.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, steps: items } : item,
                      ),
                    }))
                  }
                />
              </div>
            ))}
          </Section>

          {/* Section 7: How to Prepare for Interviews (Interactive Checklist) */}
          <Section
            title="7. How to Prepare for Interviews"
            description="Actionable interview preparation checklist items. Order can be arranged using the arrows."
          >
            <TextListEditor
              label="Interview checklist items"
              items={content.interview_checklist}
              onChange={(items) => setContent((previous) => ({ ...previous, interview_checklist: items }))}
              allowReorder={true}
              hint="Each item renders with an interactive client-side checkbox on the public page."
            />
          </Section>

          {/* Section 8: Recommended Learning Resources */}
          <Section
            title="8. Recommended Learning Resources"
            description="Curated learning materials with name, description, absolute HTTP/HTTPS URL, and optional category."
          >
            <button
              type="button"
              onClick={() =>
                setContent((previous) => ({
                  ...previous,
                  recommended_resources: [
                    ...previous.recommended_resources,
                    { name: "", description: "", url: "", category: "Documentation" },
                  ],
                }))
              }
              className="rounded-md border border-sand px-3 py-2 text-xs font-semibold text-forest hover:bg-sand-light"
            >
              Add resource
            </button>
            {content.recommended_resources.length === 0 && (
              <p className="text-xs text-charcoal-muted">No learning resources added.</p>
            )}
            {content.recommended_resources.map((res, index) => (
              <div
                key={`resource-${index}`}
                className="space-y-3 rounded-lg border border-sand-light bg-ivory/60 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-charcoal">Resource {index + 1}</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveResource(index, index - 1)}
                        aria-label={`Move resource ${index + 1} up`}
                        className="rounded border border-sand px-1.5 py-0.5 text-[10px] text-charcoal hover:bg-sand-light disabled:opacity-30"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={index === content.recommended_resources.length - 1}
                        onClick={() => moveResource(index, index + 1)}
                        aria-label={`Move resource ${index + 1} down`}
                        className="rounded border border-sand px-1.5 py-0.5 text-[10px] text-charcoal hover:bg-sand-light disabled:opacity-30"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((previous) => ({
                        ...previous,
                        recommended_resources: previous.recommended_resources.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      }))
                    }
                    className="text-xs font-semibold text-terracotta"
                  >
                    Remove
                  </button>
                </div>
                <Field label="Resource name">
                  <input
                    className={inputClass}
                    value={res.name}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        recommended_resources: previous.recommended_resources.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, name: event.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="e.g. Official Playwright Documentation"
                  />
                </Field>
                <Field label="Short description">
                  <textarea
                    className={`${textareaClass} min-h-20`}
                    value={res.description}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        recommended_resources: previous.recommended_resources.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, description: event.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="e.g. Comprehensive guide and API reference for browser automation testing."
                  />
                </Field>
                <Field
                  label="Resource URL"
                  hint="Must be an absolute HTTP or HTTPS URL (e.g. https://playwright.dev)."
                  error={
                    res.url.trim() && !isValidHttpUrl(res.url)
                      ? "Must start with http:// or https:// and have a valid host."
                      : undefined
                  }
                >
                  <input
                    type="url"
                    className={inputClass}
                    value={res.url}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        recommended_resources: previous.recommended_resources.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, url: event.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="https://example.com"
                  />
                </Field>
                <Field label="Category (optional)" hint="Suggested: Documentation, Course, Practice, Tutorial, Other">
                  <input
                    className={inputClass}
                    value={res.category ?? ""}
                    onChange={(event) =>
                      setContent((previous) => ({
                        ...previous,
                        recommended_resources: previous.recommended_resources.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, category: event.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="e.g. Documentation"
                  />
                </Field>
              </div>
            ))}
          </Section>

          {/* Section 9: Career Growth Opportunities */}
          <Section
            title="9. Career Growth Opportunities"
            description="Specialized career pathways, progression milestones, and tactical advice."
          >
            <Field label="Introduction paragraph">
              <textarea
                className={`${textareaClass} min-h-24`}
                value={content.career_growth.introduction}
                onChange={(event) =>
                  setContent((previous) => ({
                    ...previous,
                    career_growth: {
                      ...previous.career_growth,
                      introduction: event.target.value,
                    },
                  }))
                }
                placeholder="e.g. A QA Engineer can grow into several specialised roles depending on their technical strengths."
              />
            </Field>

            <TextListEditor
              label="Career progression paths"
              items={content.career_growth.paths}
              onChange={(paths) =>
                setContent((previous) => ({
                  ...previous,
                  career_growth: {
                    ...previous.career_growth,
                    paths,
                  },
                }))
              }
              allowReorder={true}
              hint="Progression tracks, e.g. QA Engineer → Automation Test Engineer → SDET"
            />

            <Field label="Quick advice line">
              <textarea
                className={`${textareaClass} min-h-20`}
                value={content.career_growth.quick_advice}
                onChange={(event) =>
                  setContent((previous) => ({
                    ...previous,
                    career_growth: {
                      ...previous.career_growth,
                      quick_advice: event.target.value,
                    },
                  }))
                }
                placeholder="e.g. Focus on programming, automation and API testing to expand your career opportunities."
              />
            </Field>
          </Section>

          {/* Section 10: Final Advice */}
          <Section
            title="10. Final Advice"
            description="Dedicated concluding guidance for freshers. Supports multiple paragraphs."
          >
            <Field label="Final advice paragraphs">
              <textarea
                className={`${textareaClass} min-h-36`}
                value={content.final_advice}
                onChange={(event) =>
                  setContent((previous) => ({
                    ...previous,
                    final_advice: event.target.value,
                  }))
                }
                placeholder="e.g. Remember that continuous practice and attention to edge cases are what distinguish great testers from good ones..."
              />
            </Field>
          </Section>

          {/* Submit bar */}
          <div className="sticky bottom-3 z-10 flex flex-col-reverse justify-between gap-3 rounded-xl border border-sand bg-white p-3 shadow-card sm:flex-row sm:items-center">
            <Link
              href="/admin/career-guides"
              className="px-3 py-2 text-center text-sm font-semibold text-charcoal-muted hover:text-forest"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={pending || !roleFamilyResolved}
              className="rounded-md bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "Saving…" : initialGuide ? "Save Changes" : "Create Guide"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
