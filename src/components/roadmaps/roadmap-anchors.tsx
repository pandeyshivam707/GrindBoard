"use client";

import { useEffect } from "react";

/** Deep links to a topic must reveal its native disclosure, including after Back/Forward.
 * Public navigation only; no task, preference or progress writes. */
export function RoadmapAnchors({ path }: { path: string }) {
  useEffect(() => {
    let frame = 0;
    function reveal() {
      const id = window.location.hash.slice(1);
      if (!/^[a-z][a-z0-9-]*$/.test(id)) return;
      const target = document.getElementById(id);
      if (!target?.closest(".roadmap-stages")) return;
      const details = target.closest("details");
      if (!details) return;
      details.open = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        target.scrollIntoView({ block: "start" }),
      );
    }
    function onClick(event: MouseEvent) {
      const link =
        event.target instanceof Element
          ? event.target.closest(".roadmap-stage-nav a")
          : null;
      if (
        link instanceof HTMLAnchorElement &&
        link.hash === window.location.hash
      )
        reveal();
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reveal);
      document.removeEventListener("click", onClick);
    };
  }, [path]);
  return null;
}
