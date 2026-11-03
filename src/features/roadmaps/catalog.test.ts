import { describe, expect, it } from "vitest";
import { PROBLEMS } from "@/data/problems";
import { publishedItems } from "@/features/core-cs/catalog";
import { isNavigationActive } from "@/data/navigation";
import {
  getCompanyRoadmap,
  getRoadmapTopic,
  resolveRoadmapResource,
  ROADMAP_CATALOG,
  unsupportedNumericalClaim,
  validateRoadmaps,
} from "./catalog";
import {
  companySlugSchema,
  getCompanyIdentity,
  roadmapTaskUrl,
  selectRoadmapTrack,
} from "./model";

const copy = () => structuredClone(ROADMAP_CATALOG);

describe("source-aware placement curriculum", () => {
  it("contains exactly five stable company slugs, seven tracks and seven shared stages", () => {
    expect(validateRoadmaps(ROADMAP_CATALOG)).toEqual([]);
    expect(ROADMAP_CATALOG.companies.map((company) => company.slug)).toEqual([
      "tcs",
      "infosys",
      "capgemini",
      "jpmorgan-chase",
      "oracle",
    ]);
    expect(
      ROADMAP_CATALOG.companies.flatMap((company) => company.tracks),
    ).toHaveLength(7);
    expect(ROADMAP_CATALOG.foundation).toHaveLength(7);
    expect(
      new Set(ROADMAP_CATALOG.foundation.flatMap((stage) => stage.topicIds)),
    ).toEqual(new Set(ROADMAP_CATALOG.topics.map((topic) => topic.id)));
  });
  it("keeps track selection deterministic and rejects unknown/repeated parameters", () => {
    const tcs = ROADMAP_CATALOG.companies[0];
    expect(selectRoadmapTrack(tcs, undefined)?.id).toBe("nqt-foundation");
    expect(selectRoadmapTrack(tcs, "digital-prime")?.id).toBe("digital-prime");
    for (const invalid of [
      "",
      "ninja-offer",
      "graduate",
      ["digital-prime"],
      ["nqt-foundation", "digital-prime"],
    ])
      expect(selectRoadmapTrack(tcs, invalid)).toBeUndefined();
  });
  it("resolves only registered company identities and preserves placeholder navigation boundaries", () => {
    for (const company of ROADMAP_CATALOG.companies) {
      expect(companySlugSchema.safeParse(company.slug).success).toBe(true);
      expect(getCompanyRoadmap(company.slug)?.name).toBe(company.name);
      expect(getCompanyIdentity(company.slug)?.name).toBe(company.name);
      expect(isNavigationActive(`/roadmap/${company.slug}`, "/roadmap")).toBe(
        true,
      );
    }
    for (const slug of [
      "toString",
      "__proto__",
      "TCS",
      "jpmorgan",
      "../oracle",
      "tcs/extra",
    ]) {
      expect(getCompanyRoadmap(slug)).toBeUndefined();
      expect(companySlugSchema.safeParse(slug).success).toBe(false);
    }
    expect(isNavigationActive("/roadmaps", "/roadmap")).toBe(false);
    expect(isNavigationActive("/analytics/extra", "/analytics")).toBe(false);
  });
  it("rejects missing companies, duplicate stages, topics, tracks, claims and invalid editorial IDs", () => {
    const missing = copy();
    missing.companies.pop();
    expect(validateRoadmaps(missing).length).toBeGreaterThan(0);
    const duplicate = copy();
    duplicate.foundation[1].id = duplicate.foundation[0].id;
    expect(validateRoadmaps(duplicate).join(" ")).toMatch(
      /Duplicate foundation stage/,
    );
    const topic = copy();
    topic.topics[1].id = topic.topics[0].id;
    expect(validateRoadmaps(topic).join(" ")).toMatch(/Duplicate topic/);
    const track = copy();
    track.companies[0].tracks[1].id = track.companies[0].tracks[0].id;
    expect(validateRoadmaps(track).join(" ")).toMatch(/Duplicate tcs track/);
    const claim = copy();
    claim.companies[0].tracks[0].claims.push(
      claim.companies[0].tracks[0].claims[0],
    );
    expect(validateRoadmaps(claim).join(" ")).toMatch(/Duplicate .* claim/);
    const invalid = copy();
    invalid.topics[0].id = "Title Derived: /bad";
    expect(validateRoadmaps(invalid).length).toBeGreaterThan(0);
  });
  it("validates stage ordering, references, duplicate topic links and recommended workload bounds", () => {
    const order = copy();
    order.companies[0].tracks[0].stages.reverse();
    expect(validateRoadmaps(order).join(" ")).toMatch(/preparation order/);
    const unknown = copy();
    unknown.foundation[0].topicIds = ["unknown"];
    expect(validateRoadmaps(unknown).join(" ")).toMatch(/unknown topic/);
    const duplicate = copy();
    duplicate.foundation[0].topicIds.push(duplicate.foundation[0].topicIds[0]);
    expect(validateRoadmaps(duplicate).join(" ")).toMatch(
      /Duplicate .* topic reference/,
    );
    const range = copy();
    range.foundation[0].sessions = { min: 5, max: 2 };
    expect(validateRoadmaps(range).join(" ")).toMatch(/workload range/);
    expect(() => getRoadmapTopic("missing")).toThrow(/Unknown roadmap topic/);
  });
  it("requires source dates, role scope, limitations and evidence for official claims", () => {
    expect(ROADMAP_CATALOG.sources).toHaveLength(8);
    for (const source of ROADMAP_CATALOG.sources) {
      expect(source.checkedOn).toBe("2026-11-04");
      expect(source.roleTrack.length).toBeGreaterThan(30);
      expect(source.limitations.length).toBeGreaterThan(50);
    }
    const badDate = copy();
    badDate.sources[0].checkedOn = "2026-02-30";
    expect(validateRoadmaps(badDate).length).toBeGreaterThan(0);
    const noScope = copy();
    noScope.sources[0].roleTrack = "";
    expect(validateRoadmaps(noScope).length).toBeGreaterThan(0);
    const noEvidence = copy();
    noEvidence.companies[0].tracks[0].claims[0].sourceIds = [];
    expect(validateRoadmaps(noEvidence).join(" ")).toMatch(
      /official claim needs evidence/,
    );
    const wrongEvidence = copy();
    wrongEvidence.companies[0].tracks[0].claims[0].sourceIds = [
      "oracle-interview",
    ];
    expect(validateRoadmaps(wrongEvidence).join(" ")).toMatch(
      /outside company scope/,
    );
  });
  it("does not present a historical drive or advice article as current recruitment policy", () => {
    const tcs = ROADMAP_CATALOG.sources.find(
      (source) => source.id === "tcs-nqt",
    );
    const oracle = ROADMAP_CATALOG.sources.find(
      (source) => source.id === "oracle-interview",
    );
    expect(tcs?.context).toMatch(/Historical 2026/);
    expect(tcs?.limitations).toMatch(/registration period has passed/);
    expect(oracle?.publishedOn).toBe("2024-09-04");
    expect(oracle?.context).toMatch(/not a 2026 graduate hiring policy/);
    for (const slug of ["infosys", "jpmorgan-chase", "oracle"])
      expect(
        getCompanyRoadmap(slug)?.tracks.some((track) =>
          track.claims.some(
            (claim) => claim.label === "Not independently verified",
          ),
        ),
      ).toBe(true);
  });
  it("rejects credentials, non-HTTPS, arbitrary or cross-company sources and impossible publication chronology", () => {
    for (const url of [
      "javascript:alert(1)",
      "http://www.tcs.com/careers",
      "https://secret@www.tcs.com/careers",
      "https://tcs.com.evil.test/careers",
      "https://www.tcs.com/careers?token=secret",
    ]) {
      const data = copy();
      data.sources[0].url = url;
      expect(validateRoadmaps(data).length, url).toBeGreaterThan(0);
      expect(
        resolveRoadmapResource(
          { kind: "source", id: "tcs-nqt", label: "Official reference" },
          data.sources,
        ),
      ).toBeNull();
    }
    const mismatch = copy();
    mismatch.sources[0].url = "https://www.infosys.com/careers/graduates.html";
    expect(validateRoadmaps(mismatch).join(" ")).toMatch(
      /source company mismatch/,
    );
    const future = copy();
    future.sources[0].publishedOn = "2027-01-01";
    expect(validateRoadmaps(future).join(" ")).toMatch(/publication date/);
  });
  it("blocks numerical outcome/round-count claims while retaining explicit recommendation ranges", () => {
    for (const text of [
      "99% selection",
      "3 rounds",
      "12 LPA",
      "20 days to placement",
      "50 questions guaranteed",
    ]) {
      expect(unsupportedNumericalClaim.test(text), text).toBe(true);
      const data = copy();
      data.companies[0].summary = text;
      expect(validateRoadmaps(data).join(" ")).toMatch(/Unsupported numerical/);
    }
    expect(
      ROADMAP_CATALOG.foundation.every(
        (stage) =>
          stage.sessions.min > 0 && stage.sessions.max >= stage.sessions.min,
      ),
    ).toBe(true);
  });
});

describe("real learning-resource integrations", () => {
  it("resolves every resource against the canonical curated and published catalogs", () => {
    for (const topic of ROADMAP_CATALOG.topics)
      for (const ref of topic.resources) {
        const resolved = resolveRoadmapResource(ref);
        expect(resolved, topic.id).not.toBeNull();
        if (ref.kind === "problem") {
          expect(PROBLEMS.some((problem) => problem.id === ref.id)).toBe(true);
          expect(resolved?.href).toBe(`/problems?problem=${ref.id}`);
          expect(resolved?.href).not.toContain("topic=");
        }
        if (ref.kind === "core")
          expect(publishedItems().some((item) => item.id === ref.id)).toBe(
            true,
          );
        expect(resolved?.external).toBe(false);
      }
    expect(
      resolveRoadmapResource({ kind: "sql-practice", slug: "left-join-counts" })
        ?.href,
    ).toBe("/core-cs/sql/practice/left-join-counts");
    expect(
      resolveRoadmapResource({ kind: "recall", subject: "cn" })?.href,
    ).toBe("/core-cs/recall?subject=cn");
  });
  it("rejects missing, unpublished, malformed and arbitrary destinations rather than inventing URLs", () => {
    for (const ref of [
      null,
      {},
      { kind: "problem", id: "custom:unknown" },
      { kind: "problem", id: "two-sum", url: "https://evil.test" },
      { kind: "core", id: "core:os:future-draft" },
      { kind: "sql-practice", slug: "missing" },
      { kind: "recall", subject: "aptitude" },
      { kind: "url", href: "/problems?topic=Arrays" },
      { kind: "source", id: "missing", label: "Unknown" },
    ])
      expect(resolveRoadmapResource(ref)).toBeNull();
    const missing = copy();
    missing.topics[0].resources = [{ kind: "problem", id: "missing" }];
    expect(validateRoadmaps(missing).join(" ")).toMatch(/invalid resource/);
  });
  it("keeps task defaults editable, bounded and in existing task categories without implicit solve links", () => {
    for (const topic of ROADMAP_CATALOG.topics) {
      expect(topic.task.title.length).toBeLessThanOrEqual(120);
      expect(Object.keys(topic.task).sort()).toEqual(["category", "title"]);
    }
  });
});

describe("safe roadmap task source URLs", () => {
  const path =
    "/roadmap/tcs?track=digital-prime#tcs-advanced-practice-graphs-dp";
  it("uses only an explicitly configured HTTPS origin or explicit loopback", () => {
    expect(roadmapTaskUrl("https://grindboard.app", path)).toBe(
      `https://grindboard.app${path}`,
    );
    expect(roadmapTaskUrl("http://127.0.0.1:3100", path)).toBe(
      `http://127.0.0.1:3100${path}`,
    );
    expect(
      roadmapTaskUrl(
        "https://grindboard.app",
        "/roadmap#programming-foundation-programming",
      ),
    ).toBe("https://grindboard.app/roadmap#programming-foundation-programming");
  });
  it("omits unsafe or unavailable defaults without guessing a request/preview hostname", () => {
    for (const origin of [
      undefined,
      "",
      "not a url",
      "http://grindboard.app",
      "https://user:secret@grindboard.app",
      "https://grindboard.app/path",
      "https://grindboard.app?token=secret",
      "https://grindboard.app#fragment",
      "https://example.com",
    ])
      expect(roadmapTaskUrl(origin, path)).toBeNull();
    for (const badPath of [
      "//evil.test",
      "https://evil.test",
      "/roadmap/missing#topic",
      "/roadmap/tcs?token=secret#topic",
      "/problems#topic",
      "/roadmap#bad/anchor",
      "/roadmap/tcs?track=%3Cscript%3E#topic",
    ])
      expect(roadmapTaskUrl("https://grindboard.app", badPath)).toBeNull();
  });
});
