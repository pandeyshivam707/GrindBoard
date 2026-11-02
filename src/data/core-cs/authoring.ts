import type { CoreStudyItem } from "@/features/core-cs/model";

type NewStudyItem = Omit<
  CoreStudyItem,
  "contentVersion" | "editorial" | "status"
> & {
  status?: CoreStudyItem["status"];
};

/** Visibility never grants editorial approval. All new material needs independent review. */
export function learningPreview(input: NewStudyItem): CoreStudyItem {
  return {
    contentVersion: 1,
    editorial: { status: "review-pending", reviewer: null, reviewedOn: null },
    status: "published",
    ...input,
  };
}

export function reference(
  title: string,
  url: string,
  section: string,
  version: string,
  consultedOn: string | null = null,
): CoreStudyItem["sources"][number] {
  return { title, url, section, version, consultedOn };
}
