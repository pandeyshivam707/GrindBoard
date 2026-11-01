import type { Metadata } from "next";
import { CoreOverview } from "@/components/core-cs/overview";

export const metadata: Metadata = {
  title: "Core CS",
  description:
    "Understand operating systems, databases, networks, object-oriented design and SQL with focused interview explanations.",
};
export default function CorePage() {
  return <CoreOverview />;
}
