import {
  House,
  CodeXml,
  Milestone,
  RefreshCcw,
  ChartNoAxesColumn,
  BookOpen,
  Zap,
  Headphones,
  Users,
  StickyNote,
  Settings,
} from "lucide-react";

export const NAVIGATION = [
  {
    title: "Workspace",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: House,
        description: "Your preparation at a glance.",
      },
      {
        href: "/problems",
        label: "Problems",
        icon: CodeXml,
        description:
          "A focused library for practicing DSA patterns and tracking your progress.",
      },
      {
        href: "/roadmap",
        label: "Roadmap",
        icon: Milestone,
        description:
          "Prepare for software placements with a shared foundation and source-aware company paths.",
      },
      {
        href: "/revision",
        label: "Revision",
        icon: RefreshCcw,
        description:
          "Revisit what you have learned, one well-timed review at a time.",
      },
      {
        href: "/analytics",
        label: "Analytics",
        icon: ChartNoAxesColumn,
        description:
          "Understand your habits and see how your preparation is adding up.",
      },
    ],
  },
  {
    title: "Interview prep",
    items: [
      {
        href: "/core-cs",
        label: "Core CS",
        icon: BookOpen,
        description:
          "Connect the essentials of operating systems, databases, networking, and OOP.",
      },
      {
        href: "/aptitude",
        label: "Aptitude",
        icon: Zap,
        description:
          "Make room for quantitative reasoning, logic, and placement assessments.",
      },
      {
        href: "/communication",
        label: "Communication",
        icon: Headphones,
        description:
          "Practice explaining your thinking and telling your story with confidence.",
      },
    ],
  },
  {
    title: "Personal",
    items: [
      {
        href: "/friends",
        label: "Friends",
        icon: Users,
        description:
          "A place to share the journey with friends, when you choose to.",
      },
      {
        href: "/notes",
        label: "Notes",
        icon: StickyNote,
        description:
          "Keep the ideas, patterns, and small breakthroughs you want to remember.",
      },
      {
        href: "/settings",
        label: "Settings",
        icon: Settings,
        description: "Make this workspace your own.",
      },
    ],
  },
] as const;

export const PAGES = NAVIGATION.flatMap((group) => [...group.items]);

/** Explicit learning modules own nested routes; other placeholders stay exact-match. */
export function isNavigationActive(pathname: string, href: string) {
  return (
    pathname === href ||
    (["/core-cs", "/roadmap"].includes(href) && pathname.startsWith(`${href}/`))
  );
}
