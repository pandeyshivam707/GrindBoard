import publishedIds from "@/data/core-cs/published-ids.json";
import { coreItemIdSchema, type CoreItemPreference } from "./model";
import type { Workspace, WorkspaceAction } from "@/types/workspace";

export const EMPTY_CORE_PREFERENCE: Readonly<CoreItemPreference> =
  Object.freeze({
    bookmarked: false,
    needsPractice: false,
  });
const published = new Set(publishedIds);

export function corePreference(
  workspace: Workspace,
  id: string,
): Readonly<CoreItemPreference> {
  return workspace.coreItemPreferences[id] ?? EMPTY_CORE_PREFERENCE;
}

export function corePreferenceReducer(
  workspace: Workspace,
  action: Extract<WorkspaceAction, { type: "core-item-preference" }>,
): Workspace {
  if (!coreItemIdSchema.safeParse(action.itemId).success) return workspace;
  const old = corePreference(workspace, action.itemId);
  // Retired/unavailable preferences survive, and can be cleared, not newly set.
  if (
    (!published.has(action.itemId) && action.value) ||
    old[action.field] === action.value
  )
    return workspace;
  return {
    ...workspace,
    coreItemPreferences: {
      ...workspace.coreItemPreferences,
      [action.itemId]: { ...old, [action.field]: action.value },
    },
  };
}
