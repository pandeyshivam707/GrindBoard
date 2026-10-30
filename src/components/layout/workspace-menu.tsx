"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Settings, LogIn, UserRound } from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/hooks/use-workspace";
import type { WorkspaceMode } from "@/types/workspace";
import { useAuth } from "@/components/auth/auth-provider";
import { SignOutButton } from "@/components/auth/account-section";

export function WorkspaceMenu({ compact = false }: { compact?: boolean }) {
  const { data, workspace, dispatch } = useWorkspace();
  const { user } = useAuth();
  if (!data || !workspace) return null;
  const name = user
    ? user.displayName || user.email || "Your account"
    : "Demo visitor";
  const initial = user
    ? (user.displayName || user.email || "G")[0].toUpperCase()
    : "D";
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={compact ? "avatar workspace-avatar" : "account"}
        aria-label={compact ? "Switch workspace" : undefined}
        title="Switch workspace"
      >
        {compact ? (
          <span aria-hidden="true">{initial}</span>
        ) : (
          <>
            <span className="avatar" aria-hidden="true">
              {initial}
            </span>
            <span className="account-copy">
              <b>{name}</b>
              <small>
                {workspace.mode === "demo"
                  ? "Demo · sample data"
                  : "Personal · cloud workspace"}
              </small>
            </span>
            <ChevronDown size={15} />
          </>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <section aria-label="Account and workspace menu">
          <DropdownMenu.Content
            className="dropdown-content workspace-dropdown"
            sideOffset={10}
            align="end"
          >
            <DropdownMenu.Label className="dropdown-label">
              {user ? user.email : "Explore Grindboard"}
            </DropdownMenu.Label>
            <DropdownMenu.RadioGroup
              value={data.activeWorkspace}
              onValueChange={(mode) =>
                dispatch({
                  type: "switch-workspace",
                  mode: mode as WorkspaceMode,
                })
              }
            >
              {(["fresh", "demo"] as const).map((mode) => (
                <DropdownMenu.RadioItem
                  value={mode}
                  key={mode}
                  className="dropdown-item"
                  disabled={mode === "fresh" && !user}
                >
                  <span>
                    <b>
                      {mode === "fresh" ? "Fresh workspace" : "Demo workspace"}
                    </b>
                    <small>
                      {mode === "fresh"
                        ? user
                          ? "Your own preparation, from zero"
                          : "Sign in for your own workspace"
                        : "Explore with clearly labeled sample data"}
                    </small>
                  </span>
                  <DropdownMenu.ItemIndicator>
                    <Check size={16} />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
            <DropdownMenu.Separator className="dropdown-separator" />
            <DropdownMenu.Item asChild>
              <Link href="/settings" className="dropdown-item">
                <Settings size={15} /> Workspace settings
              </Link>
            </DropdownMenu.Item>
            <DropdownMenu.Item asChild>
              <Link
                href={user ? "/account" : "/login"}
                className="dropdown-item"
              >
                {user ? <UserRound size={15} /> : <LogIn size={15} />}
                {user ? "Account settings" : "Sign in"}
              </Link>
            </DropdownMenu.Item>
            {user && (
              <div className="account-menu-signout">
                <SignOutButton className="dropdown-item" menuItem />
              </div>
            )}
          </DropdownMenu.Content>
        </section>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
