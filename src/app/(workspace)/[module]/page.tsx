import { notFound } from "next/navigation";
import { PAGES } from "@/data/navigation";
import { Placeholder } from "@/components/layout/placeholder";

const modules = PAGES.filter(
  (page) =>
    ![
      "/dashboard",
      "/settings",
      "/problems",
      "/notes",
      "/revision",
      "/core-cs",
      "/roadmap",
    ].includes(page.href),
);

export function generateStaticParams() {
  return modules.map((page) => ({ module: page.href.slice(1) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const slug = (await params).module;
  return {
    title:
      PAGES.find((page) => page.href === `/${slug}`)?.label ?? "Page not found",
  };
}

export default async function ModulePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ problem?: string }>;
}) {
  const slug = (await params).module;
  if (!modules.some((page) => page.href === `/${slug}`)) notFound();
  const { problem } = await searchParams;
  return (
    <Placeholder
      slug={slug}
      problemId={typeof problem === "string" ? problem : undefined}
    />
  );
}
