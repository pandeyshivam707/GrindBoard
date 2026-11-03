import type { Metadata } from "next";
import { RoadmapOverview } from "@/components/roadmaps/roadmap-overview";

export const metadata: Metadata = {
  title: "Placement roadmaps",
  description:
    "Source-aware software placement preparation paths and a shared study foundation.",
};
export default function RoadmapPage() {
  return <RoadmapOverview />;
}
