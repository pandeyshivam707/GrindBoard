import { z } from "zod";

export {
  COMPANY_IDENTITIES,
  getCompanyIdentity,
} from "@/data/roadmaps/identities";
export const companySlugSchema = z.enum([
  "tcs",
  "infosys",
  "capgemini",
  "jpmorgan-chase",
  "oracle",
]);
const id = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
  .max(100);
const text = z.string().trim().min(1).max(1800);
export const evidenceLabelSchema = z.enum([
  "Official hiring information",
  "General preparation recommendation",
  "Role-dependent",
  "Not independently verified",
]);
const officialHosts = new Set([
  "www.tcs.com",
  "www.infosys.com",
  "www.capgemini.com",
  "www.jpmorganchase.com",
  "www.oracle.com",
  "blogs.oracle.com",
]);
export const roadmapSourceSchema = z
  .object({
    id,
    company: companySlugSchema,
    title: text,
    url: z
      .string()
      .max(2048)
      .refine((value) => {
        try {
          const url = new URL(value);
          return (
            url.protocol === "https:" &&
            !url.username &&
            !url.password &&
            !url.hash &&
            !url.search &&
            !url.port &&
            officialHosts.has(url.hostname)
          );
        } catch {
          return false;
        }
      }, "Use a reviewed official HTTPS source without credentials"),
    type: z.enum([
      "Official hiring page",
      "Official programme page",
      "Official interview guidance",
    ]),
    roleTrack: text,
    checkedOn: z.iso.date(),
    publishedOn: z.iso.date().nullable(),
    context: text,
    limitations: text,
  })
  .strict();

export const roadmapResourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("problem"), id: text }).strict(),
  z.object({ kind: z.literal("core"), id: text }).strict(),
  z
    .object({
      kind: z.literal("recall"),
      subject: z.enum(["os", "dbms", "cn", "oop", "sql"]),
    })
    .strict(),
  z.object({ kind: z.literal("sql-practice"), slug: id }).strict(),
  z.object({ kind: z.literal("notes") }).strict(),
  z.object({ kind: z.literal("source"), id, label: text }).strict(),
]);
export const roadmapTopicSchema = z
  .object({
    id,
    title: text,
    why: text,
    checklist: z.array(text).min(2).max(6),
    resources: z.array(roadmapResourceSchema).max(8),
    task: z
      .object({
        title: text.max(120),
        category: z.enum([
          "DSA",
          "Core CS",
          "Aptitude",
          "Communication",
          "General study",
        ]),
      })
      .strict(),
  })
  .strict();
export const roadmapStageSchema = z
  .object({
    id,
    title: text,
    purpose: text,
    topicIds: z.array(id).min(1),
    sessions: z
      .object({
        min: z.number().int().positive(),
        max: z.number().int().positive().max(30),
      })
      .strict()
      .refine((value) => value.min <= value.max, "Invalid workload range"),
  })
  .strict();
const claimSchema = z
  .object({
    id,
    label: evidenceLabelSchema,
    text,
    sourceIds: z.array(id),
  })
  .strict();
export const roadmapTrackSchema = z
  .object({
    id,
    title: text,
    audience: text,
    priorities: z.array(text).min(3).max(6),
    claims: z.array(claimSchema).min(1),
    stages: z.array(roadmapStageSchema).length(4),
    mockChecklist: z.array(text).min(3).max(6),
  })
  .strict();
export const roadmapCompanySchema = z
  .object({
    slug: companySlugSchema,
    name: text,
    summary: text,
    sourceIds: z.array(id).min(1),
    tracks: z.array(roadmapTrackSchema).min(1).max(2),
  })
  .strict();
export const roadmapCatalogSchema = z
  .object({
    sources: z.array(roadmapSourceSchema).min(1),
    topics: z.array(roadmapTopicSchema).min(1),
    foundation: z.array(roadmapStageSchema).length(7),
    companies: z.array(roadmapCompanySchema).length(5),
  })
  .strict();

export type CompanySlug = z.infer<typeof companySlugSchema>;
export type RoadmapSource = z.infer<typeof roadmapSourceSchema>;
export type RoadmapResource = z.infer<typeof roadmapResourceSchema>;
export type RoadmapTopic = z.infer<typeof roadmapTopicSchema>;
export type RoadmapStage = z.infer<typeof roadmapStageSchema>;
export type RoadmapTrack = z.infer<typeof roadmapTrackSchema>;
export type RoadmapCompany = z.infer<typeof roadmapCompanySchema>;
export type RoadmapCatalog = z.infer<typeof roadmapCatalogSchema>;

/** Track selection is URL-backed; repeated, unknown or empty values are not silently accepted. */
export function selectRoadmapTrack(
  company: RoadmapCompany,
  value: string | string[] | undefined,
) {
  return value === undefined
    ? company.tracks[0]
    : company.tracks.find((track) => track.id === value);
}

/** The only personal action is an explicitly saved existing study task. */
export function roadmapTaskUrl(
  configuredOrigin: string | undefined,
  path: string,
): string | null {
  if (
    !configuredOrigin ||
    !/^\/roadmap(?:\/(?:tcs|infosys|capgemini|jpmorgan-chase|oracle))?(?:\?track=[a-z][a-z0-9-]*)?#[a-z][a-z0-9-]*$/.test(
      path,
    )
  )
    return null;
  try {
    const origin = new URL(configuredOrigin);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(
      origin.hostname,
    );
    const placeholder = ["example.com", "example.net", "example.org"].some(
      (host) =>
        origin.hostname === host || origin.hostname.endsWith(`.${host}`),
    );
    if (
      (origin.protocol !== "https:" &&
        !(loopback && origin.protocol === "http:")) ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash ||
      placeholder
    )
      return null;
    const url = new URL(path, origin.origin).href;
    return url.length <= 2048 ? url : null;
  } catch {
    return null;
  }
}
