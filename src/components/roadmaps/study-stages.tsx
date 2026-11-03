import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import {
  getRoadmapTopic,
  resolveRoadmapResource,
} from "@/features/roadmaps/catalog";
import { roadmapTaskUrl, type RoadmapStage } from "@/features/roadmaps/model";
import { RoadmapTaskAction } from "./task-action";
import { RoadmapAnchors } from "./roadmap-anchors";

export function StudyStages({
  stages,
  path,
}: {
  stages: readonly RoadmapStage[];
  path: string;
}) {
  return (
    <div className="roadmap-stages">
      <RoadmapAnchors path={path} />
      {stages.map((stage, index) => (
        <details
          className="roadmap-stage"
          id={stage.id}
          key={stage.id}
          open={index === 0}
        >
          <summary>
            <span
              className="roadmap-stage-number"
              aria-label={`Stage ${index + 1}`}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="roadmap-stage-heading">
              <h3>{stage.title}</h3>
              <span>
                Suggested workload: {stage.sessions.min} to {stage.sessions.max}{" "}
                focused sessions
              </span>
            </span>
            <ChevronDown size={19} aria-hidden="true" />
          </summary>
          <div className="roadmap-stage-body">
            <p className="roadmap-stage-purpose">{stage.purpose}</p>
            {stage.topicIds.map((id) => {
              const topic = getRoadmapTopic(id);
              const anchor = `${stage.id}-${topic.id}`;
              const sourceUrl = roadmapTaskUrl(
                process.env.NEXT_PUBLIC_APP_URL,
                `${path}#${anchor}`,
              );
              return (
                <article
                  className="roadmap-topic"
                  key={topic.id}
                  id={anchor}
                  aria-labelledby={`${anchor}-title`}
                >
                  <div className="roadmap-topic-copy">
                    <h4 id={`${anchor}-title`}>{topic.title}</h4>
                    <p>{topic.why}</p>
                    <ul>
                      {topic.checklist.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    {topic.id === "quant-reasoning" && (
                      <p className="roadmap-small-note">
                        Preparation checklist only. GrindBoard does not yet have
                        an Aptitude question bank.
                      </p>
                    )}
                    {topic.id === "verbal" && (
                      <p className="roadmap-small-note">
                        Preparation checklist only, not a separate communication
                        course.
                      </p>
                    )}
                    <p className="roadmap-task-suggestion">
                      <strong>Suggested task:</strong> {topic.task.title}
                    </p>
                    <RoadmapTaskAction
                      topicId={anchor}
                      defaults={{ ...topic.task, url: sourceUrl ?? "" }}
                    />
                  </div>
                  <nav
                    className="roadmap-resources"
                    aria-label={`${topic.title} resources`}
                  >
                    <h5>Study & practice</h5>
                    {topic.resources.map((reference) => {
                      const resource = resolveRoadmapResource(reference);
                      // Invalid targets fail the catalog validator, never fabricate a fallback URL.
                      if (!resource) return null;
                      return (
                        <Link
                          key={resource.href}
                          href={resource.href}
                          target={resource.external ? "_blank" : undefined}
                          rel={
                            resource.external
                              ? "noopener noreferrer"
                              : undefined
                          }
                        >
                          <span>
                            {resource.label}
                            {resource.external && (
                              <ExternalLink
                                size={14}
                                aria-label="opens in a new tab"
                              />
                            )}
                          </span>
                          <small>{resource.kind}</small>
                        </Link>
                      );
                    })}
                  </nav>
                </article>
              );
            })}
          </div>
        </details>
      ))}
    </div>
  );
}
