import { CheckCircle2, Circle, Clock3 } from "lucide-react";
import type { ProblemStatus } from "@/types/workspace";

// Presentation only: the caller supplies the existing confirmed status lookup.
const ICONS = {
  solved: CheckCircle2,
  attempted: Clock3,
  "not-started": Circle,
};

export function ProblemStatusIcon({ status }: { status: ProblemStatus }) {
  const Icon = ICONS[status];
  return <Icon size={16} className="problem-state-icon" aria-hidden="true" />;
}
