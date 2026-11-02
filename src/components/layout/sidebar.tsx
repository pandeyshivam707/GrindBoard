"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAVIGATION, isNavigationActive } from "@/data/navigation";
import { Brand } from "./brand";
import { WorkspaceMenu } from "./workspace-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { useWorkspace } from "@/hooks/use-workspace";
import { useLocalClock } from "@/hooks/use-local-clock";
import { calculateStreaks } from "@/lib/calculations/dashboard";

export function Sidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { data, workspace, dispatch } = useWorkspace();
  const { today } = useLocalClock();
  if (!data || !workspace) return null;
  const collapsed = !mobile && data.sidebarCollapsed;
  const streak = today ? calculateStreaks(workspace.events, today).current : 0;
  return (
    <aside
      className={`sidebar ${collapsed ? "is-collapsed" : ""} ${mobile ? "mobile-sidebar" : "desktop-sidebar"}`}
      aria-label={
        mobile ? "Mobile workspace navigation" : "Workspace navigation"
      }
    >
      <div className="sidebar-brand">
        <Brand compact={collapsed} />
        {!mobile && (
          <Tooltip label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <button
              className="sidebar-toggle"
              onClick={() =>
                dispatch({ type: "collapse-sidebar", collapsed: !collapsed })
              }
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>
          </Tooltip>
        )}
      </div>
      <nav aria-label="Main navigation">
        {NAVIGATION.map((group) => (
          <div className="nav-group" key={group.title}>
            {!collapsed && <h2 className="side-label">{group.title}</h2>}
            <div className="side-nav">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = isNavigationActive(pathname, href);
                const link = (
                  <Link
                    href={href}
                    className={`nav-item ${active ? "selected" : ""}`}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? label : undefined}
                    onClick={onNavigate}
                  >
                    <Icon size={18} strokeWidth={1.7} />
                    {!collapsed && (
                      <>
                        <span>{label}</span>
                        {active && (
                          <span className="nav-dot" aria-hidden="true">
                            •
                          </span>
                        )}
                      </>
                    )}
                  </Link>
                );
                return collapsed ? (
                  <Tooltip key={href} label={label}>
                    {link}
                  </Tooltip>
                ) : (
                  <div key={href}>{link}</div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="side-bottom">
        {!collapsed && (
          <Link
            href="/dashboard#activity"
            className="mini-streak"
            onClick={onNavigate}
          >
            <span className="mini-circle">{streak}</span>
            <span>
              <b>
                {streak
                  ? `Day ${streak} of showing up.`
                  : "Small steps. Real progress."}
              </b>
              <small>Consistency over intensity.</small>
            </span>
            <ArrowRight size={16} />
          </Link>
        )}
        <WorkspaceMenu compact={collapsed} />
      </div>
    </aside>
  );
}
