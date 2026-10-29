import { FocusReader } from "@/components/notes/focus-reader";
export const metadata = { title: "Focus Reader" };
export default async function NotePage({
  params,
  searchParams,
}: {
  params: Promise<{ noteId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { noteId } = await params;
  const { from } = await searchParams;
  return (
    <FocusReader
      noteId={noteId}
      from={typeof from === "string" ? from : undefined}
    />
  );
}
