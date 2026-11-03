import { PROBLEMS } from "@/data/problems";
import { CORE_SUBJECTS } from "@/data/core-cs/subjects";
import { publishedItems, studyItemHref } from "@/features/core-cs/catalog";
import {
  publishedSqlExercises,
  sqlPracticeHref,
} from "@/features/core-cs/sql-catalog";
import { recallHref } from "@/features/core-cs/recall-selection";
import { COMPANY_ROADMAPS } from "@/data/roadmaps/companies";
import { FOUNDATION_STAGES, ROADMAP_TOPICS } from "@/data/roadmaps/foundation";
import { ROADMAP_SOURCES } from "@/data/roadmaps/sources";
import {
  COMPANY_IDENTITIES,
  roadmapCatalogSchema,
  roadmapResourceSchema,
  roadmapSourceSchema,
  type RoadmapCatalog,
  type RoadmapResource,
  type RoadmapSource,
} from "./model";

export interface ResolvedResource {
  href: string;
  label: string;
  kind: string;
  external: boolean;
}

/** Resolve only typed, published targets. No made-up topic filters or practice URLs. */
export function resolveRoadmapResource(
  value: unknown,
  sources: readonly RoadmapSource[] = ROADMAP_SOURCES,
): ResolvedResource | null {
  const parsed = roadmapResourceSchema.safeParse(value);
  if (!parsed.success) return null;
  const resource: RoadmapResource = parsed.data;
  switch (resource.kind) {
    case "problem": {
      const problem = PROBLEMS.find((entry) => entry.id === resource.id);
      return problem
        ? {
            href: `/problems?problem=${encodeURIComponent(problem.id)}`,
            label: problem.title,
            kind: "DSA practice",
            external: false,
          }
        : null;
    }
    case "core": {
      const item = publishedItems().find((entry) => entry.id === resource.id);
      return item
        ? {
            href: studyItemHref(item),
            label: item.title,
            kind: "Core CS lesson",
            external: false,
          }
        : null;
    }
    case "recall": {
      const subject = CORE_SUBJECTS.find(
        (entry) => entry.id === resource.subject,
      );
      return subject && publishedItems(subject.id).length
        ? {
            href: recallHref(subject.id),
            label: `${subject.shortTitle} recall`,
            kind: "Self-test",
            external: false,
          }
        : null;
    }
    case "sql-practice": {
      const entry = publishedSqlExercises().find(
        (entry) => entry.exercise.slug === resource.slug,
      );
      return entry
        ? {
            href: sqlPracticeHref(entry.exercise.slug),
            label: entry.item.title,
            kind: "SQL manual comparison",
            external: false,
          }
        : null;
    }
    case "notes":
      return {
        href: "/notes",
        label: "Notes Library",
        kind: "Your Markdown notes",
        external: false,
      };
    case "source": {
      const source = sources.find((entry) => entry.id === resource.id);
      return source && roadmapSourceSchema.safeParse(source).success
        ? {
            href: source.url,
            label: resource.label,
            kind: "Official reference, not a practice question bank",
            external: true,
          }
        : null;
    }
  }
}

/** Editorial tripwire, not a substitute for reading primary sources or reviewing claims. */
export const unsupportedNumericalClaim =
  /\b\d+(?:\.\d+)?\s*(?:%|percent\b|lpa\b|lakhs?\b|rounds?\b|questions?\s+(?:asked|guaranteed)\b|days?\s+to\s+(?:placement|selection)\b)/i;

export function validateRoadmaps(value: unknown): string[] {
  const parsed = roadmapCatalogSchema.safeParse(value);
  if (!parsed.success)
    return parsed.error.issues.map(
      (issue) => `${issue.path.join(".")}: ${issue.message}`,
    );
  const { sources, topics, foundation, companies } = parsed.data;
  const errors: string[] = [];
  const unique = (values: string[], label: string) => {
    if (new Set(values).size !== values.length)
      errors.push(`Duplicate ${label}`);
  };
  unique(
    sources.map((entry) => entry.id),
    "source ID",
  );
  unique(
    sources.map((entry) => entry.url),
    "source URL",
  );
  unique(
    topics.map((entry) => entry.id),
    "topic ID",
  );
  unique(
    companies.map((entry) => entry.slug),
    "company slug",
  );
  const companyHosts = {
    tcs: ["www.tcs.com"],
    infosys: ["www.infosys.com"],
    capgemini: ["www.capgemini.com"],
    "jpmorgan-chase": ["www.jpmorganchase.com"],
    oracle: ["www.oracle.com", "blogs.oracle.com"],
  };
  for (const source of sources) {
    if (!companyHosts[source.company].includes(new URL(source.url).hostname))
      errors.push(`${source.id}: source company mismatch`);
    if (source.publishedOn && source.publishedOn > source.checkedOn)
      errors.push(`${source.id}: publication date is after checked date`);
    if (!companies.some((company) => company.sourceIds.includes(source.id)))
      errors.push(`${source.id}: unused source`);
  }
  unique(
    companies.flatMap((entry) =>
      entry.tracks.flatMap((track) => track.stages.map((stage) => stage.id)),
    ),
    "company stage ID",
  );
  const topicIds = new Set(topics.map((entry) => entry.id));
  const checkStages = (
    stages: RoadmapCatalog["foundation"],
    context: string,
  ) => {
    unique(
      stages.map((stage) => stage.id),
      `${context} stage ID`,
    );
    for (const stage of stages) {
      unique(stage.topicIds, `${stage.id} topic reference`);
      for (const topic of stage.topicIds)
        if (!topicIds.has(topic))
          errors.push(`${stage.id}: unknown topic ${topic}`);
    }
  };
  checkStages(foundation, "foundation");
  for (const topic of topics)
    if (!foundation.some((stage) => stage.topicIds.includes(topic.id)))
      errors.push(`${topic.id}: missing from shared foundation`);
  for (const topic of topics) {
    if (
      !topic.resources.length &&
      topic.task.category !== "Aptitude" &&
      topic.task.category !== "Communication"
    )
      errors.push(`${topic.id}: missing preparation material`);
    const resolved = topic.resources.map((resource) =>
      resolveRoadmapResource(resource, sources),
    );
    if (resolved.some((resource) => !resource))
      errors.push(`${topic.id}: invalid resource target`);
    unique(
      resolved.flatMap((resource) => (resource ? [resource.href] : [])),
      `${topic.id} resource`,
    );
  }
  for (const identity of COMPANY_IDENTITIES) {
    const company = companies.find((entry) => entry.slug === identity.slug);
    if (!company || company.name !== identity.name)
      errors.push(`Missing or incorrect company ${identity.slug}`);
  }
  for (const company of companies) {
    unique(company.sourceIds, `${company.slug} source reference`);
    unique(
      company.tracks.map((track) => track.id),
      `${company.slug} track ID`,
    );
    for (const sourceId of company.sourceIds) {
      if (
        !sources.some(
          (source) => source.id === sourceId && source.company === company.slug,
        )
      )
        errors.push(`${company.slug}: invalid company source ${sourceId}`);
    }
    for (const track of company.tracks) {
      checkStages(track.stages, track.id);
      unique(
        track.claims.map((claim) => claim.id),
        `${track.id} claim ID`,
      );
      if (
        track.stages.map((stage) => stage.title).join("|") !==
        "Foundation|Practice|Technical preparation|Interview readiness"
      )
        errors.push(`${track.id}: invalid preparation order`);
      for (const claim of track.claims) {
        if (
          claim.label === "Official hiring information" &&
          !claim.sourceIds.length
        )
          errors.push(`${claim.id}: official claim needs evidence`);
        unique(claim.sourceIds, `${claim.id} source reference`);
        for (const sourceId of claim.sourceIds)
          if (!company.sourceIds.includes(sourceId))
            errors.push(`${claim.id}: source outside company scope`);
      }
    }
  }
  // Publication dates and historical editions live in source metadata, not outcome statistics.
  const prose = [
    ...topics.flatMap((topic) => [
      topic.title,
      topic.why,
      ...topic.checklist,
      topic.task.title,
    ]),
    ...foundation.flatMap((stage) => [stage.title, stage.purpose]),
    ...companies.flatMap((company) => [
      company.summary,
      ...company.tracks.flatMap((track) => [
        track.title,
        track.audience,
        ...track.priorities,
        ...track.mockChecklist,
        ...track.claims.map((claim) => claim.text),
        ...track.stages.map((stage) => stage.purpose),
      ]),
    ]),
  ];
  if (prose.some((line) => unsupportedNumericalClaim.test(line)))
    errors.push("Unsupported numerical hiring claim; review source and scope");
  return errors;
}

export const ROADMAP_CATALOG: RoadmapCatalog = {
  sources: ROADMAP_SOURCES,
  topics: ROADMAP_TOPICS,
  foundation: FOUNDATION_STAGES,
  companies: COMPANY_ROADMAPS,
};
const errors = validateRoadmaps(ROADMAP_CATALOG);
if (errors.length)
  throw new Error(`Invalid company roadmaps:\n${errors.join("\n")}`);

export const getCompanyRoadmap = (slug: string) =>
  ROADMAP_CATALOG.companies.find((entry) => entry.slug === slug);
export function getRoadmapTopic(id: string) {
  const topic = ROADMAP_CATALOG.topics.find((entry) => entry.id === id);
  if (!topic) throw new Error(`Unknown roadmap topic: ${id}`);
  return topic;
}
