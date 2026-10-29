import { ProblemsTracker } from "@/components/problems/problems-tracker";
export const metadata = { title: "Problems Tracker" };
export default async function ProblemsPage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string }>;
}) {
  const { problem } = await searchParams;
  return (
    <ProblemsTracker
      selectedId={typeof problem === "string" ? problem : undefined}
    />
  );
}
