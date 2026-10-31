import { addDays, dateFromKey } from "@/lib/calculations/dates";
import type { ReviewItem } from "@/features/revision/selectors";

export function RevisionUpcoming({
  items,
  today,
}: {
  items: readonly ReviewItem[];
  today: string;
}) {
  return (
    <section
      className="panel revision-upcoming"
      aria-labelledby="revision-upcoming-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="revision-upcoming-heading">The next seven days</h2>
          <p>A light look ahead. Review when it’s due.</p>
        </div>
      </div>
      <ol className="revision-upcoming-list">
        {Array.from({ length: 7 }, (_, i) => {
          const date = addDays(today, i + 1);
          const group = items.filter(
            ({ record }) => record.nextReviewOn === date,
          );
          return (
            <li key={date}>
              <time dateTime={date}>
                {i === 0
                  ? "Tomorrow"
                  : dateFromKey(date).toLocaleDateString("en-GB", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
              </time>
              <span>
                {group.length} {group.length === 1 ? "problem" : "problems"}
              </span>
              {group.length > 0 && (
                <details>
                  <summary>Show problems</summary>
                  <ul>
                    {group.map(({ problem, archived }) => (
                      <li key={problem.id}>
                        {problem.title}
                        {archived ? " · Archived" : ""}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
