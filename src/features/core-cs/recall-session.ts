import {
  currentReview,
  revisitReview,
  skipReview,
  startReviewSession,
  type ReviewSession,
} from "@/features/revision/session";

export const RECALL_RATINGS = [
  "Needs practice",
  "Partly explained",
  "Can explain",
] as const;
export type RecallRating = (typeof RECALL_RATINGS)[number];
export interface RecallSession {
  traversal: ReviewSession;
  currentId: string | undefined;
  stage: "think" | "compare";
  attempted: readonly string[];
  ratings: Readonly<Partial<Record<string, RecallRating>>>;
  scratch: Readonly<Record<string, string>>;
}
export type RecallAction =
  | { type: "scratch"; id: string; value: string }
  | { type: "revealed"; id: string }
  | { type: "rate"; id: string; rating: RecallRating }
  | { type: "skip" | "next"; id: string }
  | { type: "revisit" }
  | { type: "reset" };

export function startRecall(ids: readonly string[]): RecallSession {
  const traversal = startReviewSession([...new Set(ids)].slice(0, 5));
  return {
    traversal,
    currentId: traversal.ids[0],
    stage: "think",
    attempted: [],
    ratings: {},
    scratch: {},
  };
}

/** Pure, bounded component-memory state. No workspace actions or persistence. */
export function recallReducer(
  state: RecallSession,
  action: RecallAction,
): RecallSession {
  if (action.type === "reset") return startRecall(state.traversal.ids);
  if (action.type === "revisit") {
    if (state.currentId || !state.traversal.skipped.length) return state;
    const currentId = state.traversal.skipped.at(-1);
    return {
      ...state,
      traversal: revisitReview(state.traversal),
      currentId,
      stage: "think",
    };
  }
  if (!state.currentId || action.id !== state.currentId) return state;
  const attempted = [...new Set([...state.attempted, action.id])];
  switch (action.type) {
    case "scratch":
      return {
        ...state,
        scratch: { ...state.scratch, [action.id]: action.value.slice(0, 5000) },
        attempted: action.value.trim() ? attempted : state.attempted,
      };
    case "revealed":
      return { ...state, stage: "compare", attempted };
    case "rate":
      return state.stage === "compare" && RECALL_RATINGS.includes(action.rating)
        ? {
            ...state,
            ratings: { ...state.ratings, [action.id]: action.rating },
          }
        : state;
    case "next": {
      if (state.stage !== "compare" || !state.ratings[action.id]) return state;
      const traversal = {
        ...state.traversal,
        completed: Object.keys(state.ratings),
      };
      return {
        ...state,
        traversal,
        currentId: currentReview(traversal, new Set(traversal.ids)),
        stage: "think",
      };
    }
    case "skip": {
      const ratings = { ...state.ratings };
      delete ratings[action.id];
      const traversal = skipReview(state.traversal, action.id);
      return {
        ...state,
        ratings,
        traversal,
        currentId: currentReview(traversal, new Set(traversal.ids)),
        stage: "think",
      };
    }
  }
}

export function recallSummary(state: RecallSession) {
  const ratings = Object.values(state.ratings);
  return {
    attempted: state.attempted.length,
    assessed: ratings.length,
    counts: RECALL_RATINGS.map((rating) => ({
      rating,
      count: ratings.filter((value) => value === rating).length,
    })),
    skipped: state.traversal.skipped,
  };
}
