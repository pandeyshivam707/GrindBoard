import { notFound } from "next/navigation";
import { CompanyRoadmap } from "@/components/roadmaps/company-roadmap";
import { getCompanyRoadmap } from "@/features/roadmaps/catalog";
import {
  COMPANY_IDENTITIES,
  selectRoadmapTrack,
} from "@/features/roadmaps/model";

export function generateStaticParams() {
  return COMPANY_IDENTITIES.map(({ slug }) => ({ company: slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ company: string }>;
}) {
  const company = getCompanyRoadmap((await params).company);
  return {
    title: company
      ? `${company.name} preparation roadmap`
      : "Roadmap not found",
    description: company?.summary,
  };
}
export default async function CompanyRoadmapPage({
  params,
  searchParams,
}: {
  params: Promise<{ company: string }>;
  searchParams: Promise<{ track?: string | string[] }>;
}) {
  const company = getCompanyRoadmap((await params).company);
  if (!company) notFound();
  const track = selectRoadmapTrack(company, (await searchParams).track);
  return <CompanyRoadmap company={company} track={track} />;
}
