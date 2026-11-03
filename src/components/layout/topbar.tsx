"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, Menu, Search, Settings } from "lucide-react";
import { PAGES } from "@/data/navigation";
import { getCoreSubject } from "@/data/core-cs/subjects";
import { getCompanyIdentity } from "@/data/roadmaps/identities";
import { dateFromKey } from "@/lib/calculations/dates";
import { useLocalClock } from "@/hooks/use-local-clock";
import { WorkspaceMenu } from "./workspace-menu";

export function Topbar({
  onSearch,
  onMenu,
}: {
  onSearch: () => void;
  onMenu: () => void;
}) {
  const pathname = usePathname();
  const page = PAGES.find((page) => page.href === pathname);
  const roadmapCompany = pathname.startsWith("/roadmap/")
    ? getCompanyIdentity(pathname.split("/")[2])
    : undefined;
  const coreSubject = pathname.startsWith("/core-cs/")
    ? getCoreSubject(pathname.split("/")[2])
    : undefined;
  const coreArticle = !!coreSubject && pathname.split("/").length > 3;
  const coreRecall = pathname === "/core-cs/recall";
  const coreSaved = pathname === "/core-cs/saved";
  const coreSqlPractice =
    pathname === "/core-cs/sql/practice" ||
    pathname.startsWith("/core-cs/sql/practice/");
  const { today } = useLocalClock();
  return (
    <header className="topbar">
      <button
        className="icon-button mobile-menu-button"
        aria-label="Open navigation"
        onClick={onMenu}
      >
        <Menu size={20} />
      </button>
      <nav
        className={`crumb${coreSubject || coreRecall || coreSaved || roadmapCompany ? " core-crumb" : ""}`}
        aria-label="Breadcrumb"
      >
        <Link href="/dashboard">Workspace</Link>
        <span aria-hidden="true">/</span>
        {roadmapCompany ? (
          <>
            <Link href="/roadmap">Roadmap</Link>
            <span aria-hidden="true">/</span>
            <b aria-current="page">{roadmapCompany.name}</b>
          </>
        ) : coreRecall || coreSaved ? (
          <>
            <Link href="/core-cs">Core CS</Link>
            <span aria-hidden="true">/</span>
            <b aria-current="page">{coreSaved ? "Saved" : "Recall"}</b>
          </>
        ) : coreSubject ? (
          <>
            <Link href="/core-cs">Core CS</Link>
            <span aria-hidden="true">/</span>
            {coreArticle ? (
              <>
                <Link href={`/core-cs/${coreSubject.id}`}>
                  {coreSubject.shortTitle}
                </Link>
                <span aria-hidden="true">/</span>
                <b aria-current="page">
                  {coreSqlPractice ? "Practice" : "Study"}
                </b>
              </>
            ) : (
              <b aria-current="page">{coreSubject.shortTitle}</b>
            )}
          </>
        ) : (
          <b aria-current="page">
            {page?.label ??
              (pathname.startsWith("/core-cs/") ? "Core CS" : "Workspace")}
          </b>
        )}
      </nav>
      <div className="top-right">
        <button
          className="searchbar"
          onClick={onSearch}
          aria-label="Search anything… ⌘ K"
        >
          <Search size={16} />
          <span>Search anything…</span>
          <kbd aria-hidden="true">⌘ K</kbd>
        </button>
        <Popover.Root>
          <Popover.Trigger
            className="icon-button date-control"
            aria-label="View local date"
          >
            <CalendarDays size={17} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              className="date-popover"
              align="end"
              sideOffset={12}
            >
              <span className="eyebrow">Your local calendar</span>
              <b>
                {today &&
                  dateFromKey(today).toLocaleDateString(undefined, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
              </b>
              <p>
                Weeks start on Monday. Study activity follows your device’s
                local date.
              </p>
              <Popover.Arrow className="popover-arrow" />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <Link
          href="/settings"
          className="icon-button top-settings"
          aria-label="Workspace settings"
        >
          <Settings size={17} />
        </Link>
        <WorkspaceMenu compact />
      </div>
    </header>
  );
}
