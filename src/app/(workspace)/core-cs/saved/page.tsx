import { SavedConcepts } from "@/components/core-cs/saved-concepts";
import { publishedItems, itemSummary } from "@/features/core-cs/catalog";
import { parseSavedFilters } from "@/features/core-cs/saved";
import type { CoreSearchParams } from "@/features/core-cs/filters";

export const metadata = { title: "Saved Core CS concepts" };
export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<CoreSearchParams>;
}) {
  return (
    <SavedConcepts
      items={publishedItems().map(itemSummary)}
      filters={parseSavedFilters(await searchParams)}
    />
  );
}
