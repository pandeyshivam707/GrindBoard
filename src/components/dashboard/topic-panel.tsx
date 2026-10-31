import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { topicProgress } from "@/lib/calculations/dashboard";
import type { DateKey, Workspace } from "@/types/workspace";

export function TopicPanel({
  workspace,
  today,
}: {
  workspace: Workspace;
  today: DateKey;
}) {
  return (
    <section
      className="panel topics-panel"
      id="topics"
      aria-labelledby="topics-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="topics-heading">Where you stand</h2>
          <p>Unique problems solved by topic</p>
          <p className="topic-scroll-cue">Scroll to explore all topics</p>
        </div>
        <Link className="link-label" href="/roadmap">
          Explore roadmap <ArrowRight size={14} />
        </Link>
      </div>
      <div
        className="topic-list"
        role="region"
        aria-label="Topic progress"
        tabIndex={0}
        style={{ maxHeight: 185, overflowY: "auto" }}
      >
        {topicProgress(workspace, today).map((topic) => (
          <div className="topic-row" key={topic.name}>
            <span title={`${topic.solved} of ${topic.total} solved`}>
              {topic.name}
            </span>
            <div
              className="progress"
              role="progressbar"
              aria-label={topic.name}
              aria-valuenow={topic.solved}
              aria-valuemin={0}
              aria-valuemax={topic.total}
              aria-valuetext={`${topic.solved} of ${topic.total} problems solved`}
            >
              <div
                style={{
                  width: `${topic.percentage}%`,
                  backgroundColor: topic.color,
                }}
              />
            </div>
            <b>{topic.percentage}%</b>
          </div>
        ))}
      </div>
    </section>
  );
}
