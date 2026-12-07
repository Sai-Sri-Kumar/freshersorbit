import type { ReactNode } from "react";
import type { CareerGuideContent, PublishedCareerGuide } from "@/lib/career-guides";
import { InteractiveChecklist } from "@/components/career-guide-checklist";
import { CareerGuideMarkdown, prepareProjectMarkdown } from "@/components/career-guide-markdown";

const ROLE_SUBSECTION_BACKGROUNDS = [
  "bg-sage-light/70",
  "bg-sand-light/80",
  "bg-terracotta-soft/70",
] as const;

const SKILL_CHIP_BACKGROUNDS = ["bg-sage-soft", "bg-sand", "bg-terracotta-soft"] as const;

function cleanItems(items: string[] | undefined): string[] {
  return items?.map((item) => item.trim()).filter(Boolean) ?? [];
}

export function getCareerGuidePracticalSection(content: CareerGuideContent) {
  const projects = Array.isArray(content.practical_projects)
    ? content.practical_projects.filter((item) =>
        typeof item?.title === "string" && item.title.trim()
        && typeof item.description === "string" && item.description.trim(),
      )
    : [];
  if (projects.length > 0) {
    return {
      id: "practical-projects",
      title: "Practical Projects",
      items: projects,
      description: "",
      tip: content.practical_projects_tip?.trim() ?? "",
      itemLabel: "Project",
    };
  }

  const practicalWork = content.practical_work;
  const workTitle = typeof practicalWork?.title === "string" ? practicalWork.title.trim() : "";
  const workItems = Array.isArray(practicalWork?.items)
    ? practicalWork.items.filter((item) =>
        typeof item?.title === "string" && item.title.trim()
        && typeof item.description === "string" && item.description.trim()
        && (item.skills === undefined || (Array.isArray(item.skills) && item.skills.every((skill) => typeof skill === "string"))),
      )
    : [];
  if (!workTitle || workItems.length === 0) return null;

  return {
    id: "practical-work",
    title: workTitle,
    items: workItems,
    description: typeof practicalWork?.description === "string" ? practicalWork.description.trim() : "",
    tip: "",
    itemLabel: "Work item",
  };
}

function SectionWrapper({
  id,
  sectionNumber,
  category,
  title,
  transparent = false,
  children,
}: {
  id: string;
  sectionNumber?: string;
  category?: string;
  title: string;
  transparent?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={transparent ? "scroll-mt-24" : "scroll-mt-24 rounded-xl border border-sand bg-white p-5 shadow-card sm:p-7 lg:p-8"}
    >
      <div className={transparent ? "mb-6" : "mb-6 border-b border-sand pb-4"}>
        {category || sectionNumber ? (
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
            {sectionNumber ? `${sectionNumber} / ` : ""}
            {category ?? "Guide Section"}
          </p>
        ) : null}
        <h2
          id={`${id}-heading`}
          className="mt-1 font-serif text-2xl font-bold tracking-tight text-charcoal sm:text-3xl"
        >
          {title}
        </h2>
      </div>
      <div className="space-y-6 text-sm leading-7 text-charcoal sm:text-base sm:leading-relaxed">
        {children}
      </div>
    </section>
  );
}

function TipBox({ tip, title = "Quick Tip" }: { tip: string; title?: string }) {
  return (
    <div className="flex items-start gap-3.5 rounded-xl border border-sage/70 bg-sage-light/60 p-4 text-xs leading-6 text-forest sm:text-sm">
      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-white">
        i
      </div>
      <div>
        <strong className="font-semibold text-forest-dark">{title}:</strong>{" "}
        <CareerGuideMarkdown inline className="inline">{tip}</CareerGuideMarkdown>
      </div>
    </div>
  );
}

export function CareerGuideContent({ guide }: { guide: PublishedCareerGuide }) {
  const content: CareerGuideContent = guide.content;
  const roleOverview = content.role_overview;
  const roleIntroduction = roleOverview?.introduction?.trim();
  const roleSubsections = roleOverview?.subsections.filter((item) => item.title.trim() && item.description.trim()) ?? [];
  const skillGroups = content.skills_required?.map((group) => ({
    category: group.category.trim(),
    skills: cleanItems(group.skills),
  })).filter((group) => group.category && group.skills.length > 0) ?? [];
  const skillsTip = content.skills_required_tip?.trim();
  const languages = cleanItems(content.programming_languages_and_tools?.languages);
  const tools = cleanItems(content.programming_languages_and_tools?.tools);
  const concepts = cleanItems(content.core_concepts);
  const skillDisplayGroups = [
    ...skillGroups,
    ...(languages.length ? [{ category: "Programming Languages", skills: languages }] : []),
    ...(tools.length ? [{ category: "Tools & Technologies", skills: tools }] : []),
    ...(concepts.length ? [{ category: "Core Concepts", skills: concepts }] : []),
  ];
  const practicalSection = getCareerGuidePracticalSection(content);
  const preparation = cleanItems(content.interview_preparation);
  const questions = content.interview_questions?.filter((q) => q.question.trim()) ?? [];
  const resume = cleanItems(content.resume_preparation);
  const resumeTip = content.resume_preparation_tip?.trim();
  const roadmap = content.learning_roadmap?.filter((stage) => stage.stage.trim() && cleanItems(stage.steps).length > 0) ?? [];
  const checklist = cleanItems(content.interview_checklist);
  const resources = content.recommended_resources?.filter((res) => res.name?.trim() && res.url?.trim()) ?? [];
  const careerGrowth = content.career_growth;
  const growthIntro = careerGrowth?.introduction?.trim();
  const growthPaths = cleanItems(careerGrowth?.paths);
  const growthAdvice = careerGrowth?.quick_advice?.trim();
  const hasGrowth = Boolean(growthIntro || growthPaths.length || growthAdvice);
  const finalAdvice = content.final_advice?.trim();

  const hasAnySkills = Boolean(skillGroups.length || languages.length || tools.length || concepts.length);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* 1. Role Overview / Understanding the Role */}
      {roleIntroduction || roleSubsections.length ? (
        <SectionWrapper
          id="role-overview"
          sectionNumber="01"
          category="Role Overview"
          title="Role Overview"
        >
          {roleIntroduction ? (
            <CareerGuideMarkdown className="prose max-w-none text-charcoal sm:text-base">
              {roleIntroduction}
            </CareerGuideMarkdown>
          ) : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {roleSubsections.map((subsection, index) => (
              <article
                key={`${index}-${subsection.title}`}
                className={`rounded-xl border border-sand p-5 shadow-subtle sm:p-6 ${ROLE_SUBSECTION_BACKGROUNDS[index % ROLE_SUBSECTION_BACKGROUNDS.length]}`}
              >
                <h3 className="mb-3 font-serif text-lg font-bold text-charcoal sm:text-xl">
                  {subsection.title}
                </h3>
                <CareerGuideMarkdown className="prose max-w-none text-charcoal sm:text-base">
                  {subsection.description}
                </CareerGuideMarkdown>
              </article>
            ))}
          </div>
        </SectionWrapper>
      ) : null}

      {/* 2. Unified Skills Section: Core Skills, Languages, Tools & Core Concepts */}
      {hasAnySkills ? (
        <SectionWrapper
          id="skills"
          sectionNumber="02"
          category="Technical & Core Competencies"
          title="Skills"
          transparent
        >
          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
            {skillDisplayGroups.map((group, groupIndex) => (
              <article
                key={`${groupIndex}-${group.category}`}
                className={`rounded-xl border border-sand bg-white p-5 shadow-subtle ${group.category === "Core Concepts" ? "md:col-span-2" : ""
                  }`}
              >
                <h3 className="mb-3 font-serif text-lg font-bold text-charcoal">
                  {group.category}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {group.skills.map((skill, index) => (
                    <span
                      key={`${groupIndex}-${index}-${skill}`}
                      className={`inline-flex max-w-full items-center rounded-full border border-forest/10 px-3 py-1 text-xs font-semibold text-charcoal shadow-subtle font-mono sm:text-sm ${SKILL_CHIP_BACKGROUNDS[groupIndex % SKILL_CHIP_BACKGROUNDS.length]}`}
                    >
                      <CareerGuideMarkdown inline>{skill}</CareerGuideMarkdown>
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>

          {skillsTip ? <TipBox tip={skillsTip} title="Skills Tip" /> : null}
        </SectionWrapper>
      ) : null}

      {/* 3. Practical Projects or Practical Work — shared responsive card layout */}
      {practicalSection ? (
        <SectionWrapper
          id={practicalSection.id}
          sectionNumber="03"
          category="Hands-On Portfolio"
          title={practicalSection.title}
        >
          {practicalSection.description ? (
            <CareerGuideMarkdown className="prose max-w-none text-charcoal sm:text-base">
              {practicalSection.description}
            </CareerGuideMarkdown>
          ) : null}
          <div className="flex flex-col gap-5">
            {practicalSection.items.map((project, index) => {
              const projectSkills = cleanItems(project.skills);
              return (
                <article
                  key={`${index}-${project.title}`}
                  className="flex flex-col sm:flex-row gap-0 rounded-xl border border-sand bg-ivory/60 shadow-subtle transition-all duration-150 hover:border-forest/30 hover:shadow-card overflow-hidden"
                >
                  {/* Left accent strip — project number */}
                  <div className="flex shrink-0 items-center justify-center bg-forest/8 border-b sm:border-b-0 sm:border-r border-sand px-5 py-4 sm:py-0 sm:w-20 sm:min-h-full">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-forest/60">
                        {practicalSection.itemLabel}
                      </span>
                      <span className="font-serif text-3xl font-bold leading-none text-terracotta">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                  </div>

                  {/* Right content area */}
                  <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                    <div className="space-y-2">
                      <h3 className="font-serif text-lg font-bold leading-snug text-charcoal sm:text-xl">
                        {project.title.trim()}
                      </h3>
                      <CareerGuideMarkdown className="text-sm leading-relaxed text-charcoal-muted">
                        {prepareProjectMarkdown(project.description.trim())}
                      </CareerGuideMarkdown>
                    </div>

                    {projectSkills.length ? (
                      <div className="border-t border-sand pt-3.5">
                        <p className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                          Skills Applied
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {projectSkills.map((s, i) => (
                            <span
                              key={i}
                              className="rounded-md border border-sand/80 bg-white px-2 py-0.5 font-mono text-xs text-charcoal shadow-subtle"
                            >
                              <CareerGuideMarkdown inline>{s}</CareerGuideMarkdown>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          {practicalSection.tip ? <TipBox tip={practicalSection.tip} title="Project Tip" /> : null}
        </SectionWrapper>
      ) : null}

      {/* 4. Interview Checklist — Redesigned Interactive Cards & Progress Tracker */}
      {checklist.length ? (
        <SectionWrapper
          id="interview-checklist"
          sectionNumber="04"
          category="Preparation Tracker"
          title="Interview Checklist"
        >
          <InteractiveChecklist items={checklist} />
        </SectionWrapper>
      ) : null}

      {/* 5. Resume Preparation */}
      {resume.length ? (
        <SectionWrapper
          id="resume-preparation"
          sectionNumber="05"
          category="Application Readiness"
          title="Resume Preparation"
        >
          <div className="rounded-xl border border-sand bg-ivory/60 p-5 sm:p-6 shadow-subtle">
            <h3 className="mb-3.5 font-serif text-lg font-semibold text-charcoal sm:text-xl">
              High-Impact Resume Guidance
            </h3>
            <ul className="space-y-3">
              {resume.map((item, index) => (
                <li key={`${index}-${item}`} className="flex items-start gap-3 text-sm sm:text-base">
                  <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-forest text-[10px] text-white font-bold">
                    ✓
                  </span>
                  <span className="text-charcoal leading-relaxed">
                    <CareerGuideMarkdown inline>{item}</CareerGuideMarkdown>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {resumeTip ? <TipBox tip={resumeTip} title="Resume Tip" /> : null}
        </SectionWrapper>
      ) : null}

      {/* 6. Learning Roadmap */}
      {roadmap.length ? (
        <SectionWrapper
          id="learning-roadmap"
          sectionNumber="06"
          category="Step-by-Step Path"
          title="Learning Roadmap"
        >
          <div className="relative ml-2 space-y-6 border-l-2 border-forest/25 pl-6 sm:ml-4 sm:space-y-8 sm:pl-8">
            {roadmap.map((stage, index) => (
              <div key={`${index}-${stage.stage}`} className="relative">
                <span className="absolute -left-[31px] top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-forest text-xs font-bold text-white sm:-left-[39px] sm:h-7 sm:w-7 sm:text-sm font-mono">
                  {index + 1}
                </span>
                <article className="rounded-xl border border-sand bg-ivory/60 p-5 sm:p-6 shadow-subtle">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h3 className="font-serif text-lg font-bold text-charcoal sm:text-xl">
                      {stage.stage.trim()}
                    </h3>
                  </div>
                  {stage.outcome?.trim() ? (
                    <div className="mb-3.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                      <strong className="text-charcoal font-semibold">Expected Outcome:</strong>{" "}
                      <CareerGuideMarkdown inline>{stage.outcome.trim()}</CareerGuideMarkdown>
                    </div>
                  ) : null}
                  <div className="border-t border-sand pt-3.5">
                    <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                      Milestones
                    </p>
                    <ul className="space-y-1.5 pl-4 list-disc text-sm text-charcoal">
                      {cleanItems(stage.steps).map((step, sIdx) => (
                        <li key={sIdx}><CareerGuideMarkdown inline>{step}</CareerGuideMarkdown></li>
                      ))}
                    </ul>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </SectionWrapper>
      ) : null}

      {/* 7. Interview Preparation & Common Questions */}
      {preparation.length || questions.length ? (
        <SectionWrapper
          id="interview-preparation"
          sectionNumber="07"
          category="Interview Execution"
          title="Interview Preparation"
        >
          {preparation.length ? (
            <div>
              <h3 className="mb-3.5 font-serif text-lg font-semibold text-charcoal">
                Preparation Strategy
              </h3>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {preparation.map((item, index) => (
                  <li
                    key={`${index}-${item}`}
                    className="flex items-start gap-3 rounded-xl border border-sand bg-ivory/60 p-4 text-sm shadow-subtle"
                  >
                    <span className="mt-0.5 text-forest font-bold shrink-0">→</span>
                    <span className="leading-snug"><CareerGuideMarkdown inline>{item}</CareerGuideMarkdown></span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {questions.length ? (
            <div id="common-interview-questions" className="pt-3">
              <h3 className="mb-3.5 font-serif text-lg font-semibold text-charcoal">
                Common Interview Questions
              </h3>
              <ol className="space-y-4">
                {questions.map((item, index) => (
                  <li
                    key={`${index}-${item.question}`}
                    className="rounded-xl border border-sand bg-ivory/60 p-5 text-sm shadow-subtle sm:p-6"
                  >
                    <div className="font-serif text-base font-semibold text-charcoal sm:text-lg">
                      {index + 1}. <CareerGuideMarkdown inline>{item.question.trim()}</CareerGuideMarkdown>
                    </div>
                    {item.answer_outline?.trim() ? (
                      <div className="mt-3 border-t border-sand/80 pt-2.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                        <strong className="text-forest font-semibold">Answer outline:</strong>{" "}
                        <CareerGuideMarkdown className="mt-1 leading-relaxed text-charcoal">
                          {item.answer_outline.trim()}
                        </CareerGuideMarkdown>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </SectionWrapper>
      ) : null}

      {/* 8. Recommended Learning Resources */}
      {resources.length ? (
        <SectionWrapper
          id="recommended-resources"
          sectionNumber="08"
          category="Curated Directory"
          title="Recommended Learning Resources"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {resources.map((resource, index) => (
              <article
                key={`${index}-${resource.name}`}
                className="flex flex-col justify-between rounded-xl border border-sand bg-ivory/60 p-5 transition-all duration-150 hover:border-forest/40 hover:shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-base font-bold text-charcoal sm:text-lg">
                      <a
                        href={resource.url.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-forest hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
                      >
                        {resource.name.trim()}
                        <span aria-hidden="true" className="ml-1 inline-block text-xs">↗</span>
                      </a>
                    </h3>
                    {resource.category?.trim() ? (
                      <span className="shrink-0 rounded-full bg-sand-light px-2.5 py-0.5 font-mono text-xs font-medium text-charcoal-muted border border-sand">
                        {resource.category.trim()}
                      </span>
                    ) : null}
                  </div>
                  {resource.description?.trim() ? (
                    <div className="mt-2 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                      <CareerGuideMarkdown>
                        {resource.description.trim()}
                      </CareerGuideMarkdown>
                    </div>
                  ) : null}
                </div>
                <div className="mt-4 pt-3 border-t border-sand/80">
                  <a
                    href={resource.url.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-xs font-semibold text-forest hover:underline"
                  >
                    Visit resource <span aria-hidden="true" className="ml-1">→</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </SectionWrapper>
      ) : null}

      {/* 9. Career Growth */}
      {hasGrowth ? (
        <SectionWrapper
          id="career-growth"
          sectionNumber="09"
          category="Long-Term Trajectory"
          title="Career Growth"
        >
          {growthIntro ? <CareerGuideMarkdown className="leading-relaxed text-charcoal">{growthIntro}</CareerGuideMarkdown> : null}

          {growthPaths.length ? (
            <div>
              <h3 className="mb-3 font-serif text-lg font-semibold text-charcoal">
                Career Progression Pathways
              </h3>
              <div className="space-y-2.5">
                {growthPaths.map((path, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-sand bg-ivory/60 p-4 text-sm font-medium text-charcoal shadow-subtle"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[10px] text-white font-bold font-mono">
                      {idx + 1}
                    </span>
                    <span><CareerGuideMarkdown inline>{path}</CareerGuideMarkdown></span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {growthAdvice ? (
            <div className="rounded-xl border border-terracotta/25 bg-terracotta-soft/60 p-5 text-sm leading-relaxed text-charcoal shadow-subtle">
              <strong className="font-semibold text-terracotta-dark">Quick Advice:</strong>{" "}
              <CareerGuideMarkdown inline>{growthAdvice}</CareerGuideMarkdown>
            </div>
          ) : null}
        </SectionWrapper>
      ) : null}

      {/* 10. Final Advice */}
      {finalAdvice ? (
        <section
          id="final-advice"
          aria-labelledby="final-advice-heading"
          title="Final Advice"
          className="scroll-mt-24 rounded-xl bg-forest p-6 text-white shadow-card sm:p-8 lg:p-10"
        >
          <div className="max-w-2xl space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sage-soft">
              10 / Concluding Guidance
            </p>
            <h2
              id="final-advice-heading"
              className="font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl"
            >
              Final Advice
            </h2>
            <div className="text-sm leading-relaxed text-sand-light sm:text-base">
              <CareerGuideMarkdown className="leading-relaxed">{finalAdvice}</CareerGuideMarkdown>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
