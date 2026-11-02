import type { ReactNode } from "react";
import "@/styles/core-cs.css";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return <div className="core-cs">{children}</div>;
}
