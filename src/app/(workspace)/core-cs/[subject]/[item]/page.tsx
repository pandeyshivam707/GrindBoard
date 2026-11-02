import { notFound } from "next/navigation";
import { getCoreSubject } from "@/data/core-cs/subjects";
import { publishedItems, resolveStudyItem } from "@/features/core-cs/catalog";
import { StudyReader } from "@/components/core-cs/study-reader";

interface Props {
  params: Promise<{ subject: string; item: string }>;
}
export function generateStaticParams() {
  return publishedItems().map((item) => ({
    subject: item.subject,
    item: item.slug,
  }));
}
export async function generateMetadata({ params }: Props) {
  const path = await params;
  const item = resolveStudyItem(path.subject, path.item);
  return {
    title: item?.title ?? "Study item not found",
    description: item?.objective,
  };
}
export default async function StudyPage({ params }: Props) {
  const path = await params;
  const subject = getCoreSubject(path.subject);
  const item = resolveStudyItem(path.subject, path.item);
  if (!subject || !item) notFound();
  return <StudyReader subject={subject} item={item} />;
}
