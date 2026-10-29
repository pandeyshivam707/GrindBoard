"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { Search, ArrowUpRight, CodeXml } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { PAGES } from "@/data/navigation";
import {
  workspaceProblems,
  isCustomProblem,
} from "@/features/problems/catalog";
import { useWorkspace } from "@/hooks/use-workspace";

export function CommandSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { workspace } = useWorkspace();
  const problems = workspaceProblems(workspace);
  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Find your next step"
      description={`Search pages, dashboard sections, or ${problems.length} curated and personal DSA problems.`}
      className="search-dialog"
    >
      <Command label="Global search" loop>
        <div className="command-input">
          <Search size={18} />
          <Command.Input
            placeholder="Search pages, problems, topics…"
            aria-label="Search pages and problems"
          />
        </div>
        <Command.List>
          <Command.Empty>
            No results found. Try a page, topic, or problem name.
          </Command.Empty>
          <Command.Group heading="Pages">
            {PAGES.map(({ href, label, icon: Icon }) => (
              <Command.Item
                key={href}
                value={`page ${label}`}
                onSelect={() => navigate(href)}
              >
                <Icon size={17} />
                <span>{label}</span>
                <ArrowUpRight size={14} />
              </Command.Item>
            ))}
          </Command.Group>
          <Command.Group heading="Dashboard sections">
            {[
              ["Today's focus", "focus"],
              ["Study activity", "activity"],
              ["Topic progress", "topics"],
              ["Revision preview", "reviews"],
            ].map(([label, id]) => (
              <Command.Item
                key={id}
                value={`section ${label}`}
                onSelect={() => navigate(`/dashboard#${id}`)}
              >
                <Search size={16} />
                <span>{label}</span>
              </Command.Item>
            ))}
          </Command.Group>
          <Command.Group heading="Curated and personal problems">
            {problems.map((problem) => (
              <Command.Item
                key={problem.id}
                value={`${problem.title} ${problem.topic} ${problem.difficulty}`}
                onSelect={() =>
                  navigate(
                    `/problems?problem=${encodeURIComponent(problem.id)}`,
                  )
                }
              >
                <CodeXml size={17} />
                <span>
                  {problem.title}
                  <small>
                    {problem.topic} · {problem.difficulty}
                    {isCustomProblem(problem) ? " · Personal" : ""}
                  </small>
                </span>
                <ArrowUpRight size={14} />
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
        <div className="command-footer">
          <span>↑ ↓ to navigate</span>
          <span>↵ to open</span>
          <kbd>esc</kbd>
        </div>
      </Command>
    </Dialog>
  );
}
