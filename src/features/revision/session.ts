/** Ephemeral traversal only. Persisted history belongs exclusively to StudyEvent. */
export interface ReviewSession {
  ids: readonly string[];
  skipped: readonly string[];
  completed: readonly string[];
}
export const startReviewSession = (ids: readonly string[]): ReviewSession => ({
  ids: [...new Set(ids)],
  skipped: [],
  completed: [],
});
export function currentReview(
  session: ReviewSession,
  eligible: ReadonlySet<string>,
) {
  return session.ids.find(
    (id) =>
      eligible.has(id) &&
      !session.skipped.includes(id) &&
      !session.completed.includes(id),
  );
}
export function skipReview(session: ReviewSession, id: string): ReviewSession {
  return { ...session, skipped: [...new Set([...session.skipped, id])] };
}
export function confirmReview(
  session: ReviewSession,
  id: string,
): ReviewSession {
  return { ...session, completed: [...new Set([...session.completed, id])] };
}
export function revisitReview(session: ReviewSession): ReviewSession {
  return { ...session, skipped: session.skipped.slice(0, -1) };
}
