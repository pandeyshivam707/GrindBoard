import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ROADMAP_CATALOG } from "@/features/roadmaps/catalog";
import type { RoadmapCompany, RoadmapTrack } from "@/features/roadmaps/model";
import { StudyStages } from "./study-stages";
import { RoadmapWorkspaceNotice } from "./task-action";

export function CompanyRoadmap({
  company,
  track,
}: {
  company: RoadmapCompany;
  track: RoadmapTrack | undefined;
}) {
  const sources = ROADMAP_CATALOG.sources.filter((source) =>
    company.sourceIds.includes(source.id),
  );
  return (
    <div className="roadmap-page">
      <Link className="roadmap-back" href="/roadmap">
        All company paths
      </Link>
      <header className="roadmap-header">
        <h1>{company.name} preparation</h1>
        <p>{company.summary}</p>
      </header>
      <section className="roadmap-track-panel" aria-labelledby="track-title">
        <div>
          <h2 id="track-title">Choose your preparation track</h2>
          <p>A study sequence, not the employer’s selection process.</p>
        </div>
        {company.tracks.length > 1 ? (
          <form
            action={`/roadmap/${company.slug}`}
            key={track?.id ?? "invalid"}
          >
            <label htmlFor="roadmap-track">Target track</label>
            <div className="roadmap-track-controls">
              <select
                id="roadmap-track"
                name="track"
                defaultValue={track?.id ?? ""}
              >
                {!track && (
                  <option value="" disabled>
                    Choose a supported track
                  </option>
                )}
                {company.tracks.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                  </option>
                ))}
              </select>
              <button type="submit" className="roadmap-primary-action">
                View track
              </button>
            </div>
          </form>
        ) : (
          <p className="roadmap-single-track">{company.tracks[0].title}</p>
        )}
      </section>
      {track && (
        <nav className="roadmap-stage-nav" aria-label="On this roadmap">
          <a href="#study-sequence">Study stages</a>
          <a href="#sources-title">Sources & limits</a>
        </nav>
      )}
      {!track ? (
        <section
          className="roadmap-empty"
          aria-labelledby="invalid-track-title"
        >
          <h2 id="invalid-track-title">That track isn’t available</h2>
          <p>
            Choose a listed track. No preparation or saved task has been
            changed.
          </p>
          <Link
            href={`/roadmap/${company.slug}`}
            className="roadmap-text-action"
          >
            Open the default track
          </Link>
        </section>
      ) : (
        <>
          <section className="roadmap-section" aria-labelledby="context-title">
            <div className="roadmap-section-head">
              <h2 id="context-title">Role & hiring context</h2>
              <p>{track.audience}</p>
            </div>
            <div className="roadmap-claims">
              {track.claims.map((claim) => (
                <article key={claim.id}>
                  <h3>{claim.label}</h3>
                  <p>{claim.text}</p>
                  {claim.sourceIds.length > 0 && (
                    <nav aria-label={`${claim.id} evidence`}>
                      {claim.sourceIds.map((id) => (
                        <a
                          key={id}
                          href={`#source-${id}`}
                          className="roadmap-citation"
                        >
                          {sources.find((source) => source.id === id)?.title}
                        </a>
                      ))}
                    </nav>
                  )}
                </article>
              ))}
            </div>
          </section>
          <section
            className="roadmap-priorities"
            aria-labelledby="priorities-title"
          >
            <div>
              <h2 id="priorities-title">Preparation priorities</h2>
              <span>General preparation recommendation</span>
            </div>
            <ul>
              {track.priorities.map((priority) => (
                <li key={priority}>{priority}</li>
              ))}
            </ul>
          </section>
          <section
            className="roadmap-section"
            id="study-sequence"
            aria-labelledby="study-sequence-title"
          >
            <div className="roadmap-section-head">
              <h2 id="study-sequence-title">Your study sequence</h2>
              <p>
                Follow the stages, open a topic, then choose a practical next
                task.
              </p>
            </div>
            <nav className="roadmap-stage-nav" aria-label="Study stages">
              {track.stages.map((stage) => (
                <a key={stage.id} href={`#${stage.id}`}>
                  {stage.title}
                </a>
              ))}
            </nav>
            <p className="roadmap-workload-note">
              General preparation recommendation. Session ranges are adjustable
              workloads, not deadlines or hiring timelines. DSA links are
              selected practice, not verified company-asked questions. Core CS
              resources remain learning previews with independent editorial
              review pending.
            </p>
            <RoadmapWorkspaceNotice />
            <StudyStages
              stages={track.stages}
              path={`/roadmap/${company.slug}?track=${track.id}`}
            />
          </section>
          <section className="roadmap-mock" aria-labelledby="mock-title">
            <div>
              <h2 id="mock-title">Before a mock interview</h2>
              <p>
                Use these prompts to check your explanation. Nothing is marked
                complete by opening this page.
              </p>
            </div>
            <ul>
              {track.mockChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link href="/notes" className="roadmap-text-action">
              Keep your reflections in Notes
            </Link>
          </section>
        </>
      )}
      <section
        className="roadmap-section roadmap-sources"
        aria-labelledby="sources-title"
      >
        <div className="roadmap-section-head">
          <h2 id="sources-title">Sources & limits</h2>
          <p>
            Primary pages checked for the scoped summaries below, not a promise
            of a current opening. Your job description and invitation take
            precedence.
          </p>
        </div>
        <div>
          {sources.map((source) => (
            <article id={`source-${source.id}`} key={source.id}>
              <h3>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.title}
                  <ExternalLink size={16} aria-label="opens in a new tab" />
                </a>
              </h3>
              <dl>
                <div>
                  <dt>Source type</dt>
                  <dd>{source.type}</dd>
                </div>
                <div>
                  <dt>Scope</dt>
                  <dd>{source.roleTrack}</dd>
                </div>
                <div>
                  <dt>Checked</dt>
                  <dd>
                    <time dateTime={source.checkedOn}>{source.checkedOn}</time>
                    {source.publishedOn && (
                      <>
                        ; published{" "}
                        <time dateTime={source.publishedOn}>
                          {source.publishedOn}
                        </time>
                      </>
                    )}
                  </dd>
                </div>
              </dl>
              <p>
                <strong>{source.context}</strong>
              </p>
              <p>{source.limitations}</p>
            </article>
          ))}
        </div>
      </section>
      <div className="roadmap-end-links">
        <Link href="/roadmap">All company paths</Link>
        <Link href="/roadmap#shared-foundation">Shared foundation</Link>
        <Link href="/dashboard#focus">Your study tasks</Link>
      </div>
    </div>
  );
}
