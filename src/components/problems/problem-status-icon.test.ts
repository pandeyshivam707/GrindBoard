import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProblemStatusIcon } from "./problem-status-icon";

describe("confirmed problem status presentation", () => {
  it.each([
    ["solved", "lucide-circle-check"],
    ["attempted", "lucide-clock"],
    ["not-started", "lucide-circle"],
  ] as const)(
    "uses a distinct decorative icon for %s without changing status",
    (status, icon) => {
      const markup = renderToStaticMarkup(
        createElement(ProblemStatusIcon, { status }),
      );
      expect(markup).toContain(icon);
      expect(markup).toContain('aria-hidden="true"');
      expect(markup).toContain('class="lucide');
      expect(markup).toContain("problem-state-icon");
      expect(markup).not.toContain("tabindex");
    },
  );
});
