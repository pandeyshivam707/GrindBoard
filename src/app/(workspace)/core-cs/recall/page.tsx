import { CORE_SUBJECTS } from "@/data/core-cs/subjects";
import { publishedItems } from "@/features/core-cs/catalog";
import { selectRecall } from "@/features/core-cs/recall-selection";
import type { CoreSearchParams } from "@/features/core-cs/filters";
import { RecallLauncher } from "@/components/core-cs/recall-launcher";

export const metadata = { title: "Core CS recall" };
export default async function RecallPage({
  searchParams,
}: {
  searchParams: Promise<CoreSearchParams>;
}) {
  const selection = selectRecall(
    await searchParams,
    CORE_SUBJECTS,
    publishedItems(),
  );
  return (
    <RecallLauncher
      key={JSON.stringify(selection)}
      selection={selection}
      subjects={CORE_SUBJECTS.map(({ id, title, description }) => ({
        id,
        title,
        description,
        count: publishedItems(id).length,
      }))}
    />
  );
}
