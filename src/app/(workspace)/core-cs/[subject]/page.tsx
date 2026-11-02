import { notFound } from "next/navigation";
import { getCoreSubject } from "@/data/core-cs/subjects";
import {
  parseCoreFilters,
  type CoreSearchParams,
} from "@/features/core-cs/filters";
import { SubjectBrowser } from "@/components/core-cs/subject-browser";
import { publishedTopics } from "@/features/core-cs/catalog";

interface Props {
  params: Promise<{ subject: string }>;
  searchParams: Promise<CoreSearchParams>;
}
export async function generateMetadata({ params }: Pick<Props, "params">) {
  const subject = getCoreSubject((await params).subject);
  return {
    title: subject?.title ?? "Subject not found",
    description: subject?.description,
  };
}
export default async function SubjectPage({ params, searchParams }: Props) {
  const subject = getCoreSubject((await params).subject);
  if (!subject) notFound();
  return (
    <SubjectBrowser
      subject={subject}
      filters={parseCoreFilters(
        await searchParams,
        subject,
        publishedTopics(subject.id).map((topic) => topic.id),
      )}
    />
  );
}
