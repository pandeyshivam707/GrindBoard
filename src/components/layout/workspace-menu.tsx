"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Settings } from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/hooks/use-workspace";
import type { WorkspaceMode } from "@/types/workspace";

export function WorkspaceMenu({ compact = false }: { compact?: boolean }) {
  const { data, workspace, dispatch } = useWorkspace();
  if (!data || !workspace) return null;
  const name =
    workspace.displayName ||
    (workspace.mode === "demo" ? "Demo workspace" : "Your workspace");
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className={compact ? "avatar workspace-avatar" : "account"}
        aria-label={compact ? "Switch workspace" : undefined}
        title="Switch workspace"
      >
        {compact ? (
          <span aria-hidden="true">
            {workspace.displayName
              ? workspace.displayName[0].toUpperCase()
              : "G"}
          </span>
        ) : (
          <>
            <span className="avatar" aria-hidden="true">
              {workspace.displayName
                ? workspace.displayName[0].toUpperCase()
                : "G"}
            </span>
            <span className="account-copy">
              <b>{name}</b>
              <small>
                {workspace.mode === "demo"
                  ? "Sample data · local only"
                  : "Personal · local only"}
              </small>
            </span>
            <ChevronDown size={15} />
          </>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="dropdown-content workspace-dropdown"
          sideOffset={10}
          align="end"
        >
          <DropdownMenu.Label className="dropdown-label">
            Choose a local workspace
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
              >
                <span>
                  <b>
                    {mode === "fresh" ? "Fresh workspace" : "Demo workspace"}
                  </b>
                  <small>
                    {mode === "fresh"
                      ? "Your own preparation, from zero"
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
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
