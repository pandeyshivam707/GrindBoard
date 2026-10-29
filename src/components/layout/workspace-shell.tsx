"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandSearch } from "./command-search";
import { Dialog } from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useWorkspace } from "@/hooks/use-workspace";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { data, warning } = useWorkspace();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  if (!data)
    return (
      <div className="workspace-loading" role="status">
        <span className="loading-mark" />
        <p>Opening your workspace…</p>
      </div>
    );
  return (
    <TooltipProvider delayDuration={250}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div
        className={`app-frame ${data.sidebarCollapsed ? "sidebar-collapsed" : ""}`}
      >
        <Sidebar />
        <div className="app-content">
          <Topbar
            onSearch={() => setSearchOpen(true)}
            onMenu={() => setMenuOpen(true)}
          />
          {warning && (
            <p className="storage-warning" role="status">
              {warning}
            </p>
          )}
          <main id="main-content" className="main" tabIndex={-1}>
            {data.activeWorkspace === "fresh" && (
              <p className="account-local-banner">
                Account-local workspace · Progress stays in this browser. Cloud
                sync is not active yet.
              </p>
            )}
            {children}
          </main>
        </div>
      </div>
      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <Dialog
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title="Your workspace"
        description="Choose a page or switch your local workspace."
        className="navigation-drawer"
      >
        <Sidebar mobile onNavigate={() => setMenuOpen(false)} />
      </Dialog>
    </TooltipProvider>
  );
}
