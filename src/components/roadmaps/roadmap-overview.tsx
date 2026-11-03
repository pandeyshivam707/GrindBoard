import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ROADMAP_CATALOG } from "@/features/roadmaps/catalog";
import { StudyStages } from "./study-stages";
import { RoadmapWorkspaceNotice } from "./task-action";

export function RoadmapOverview() {
  return (
    <div className="roadmap-page">
      <header className="roadmap-header">
        <h1>Preparation, with direction.</h1>
        <p>
          A shared software-placement foundation, then a path for the role
          you’re targeting.
        </p>
      </header>
      <div className="roadmap-intro">
        <div>
          <h2>Choose a target. Keep the fundamentals.</h2>
          <p>
            Pick a company, check the source context, then turn a topic into a
            study task. These are preparation guides, not hiring predictions or
            lists of company-asked questions.
          </p>
        </div>
        <a className="roadmap-primary-action" href="#shared-foundation">
          Start foundation
        </a>
      </div>
      <section aria-labelledby="companies-title" className="roadmap-section">
        <div className="roadmap-section-head">
          <h2 id="companies-title">Company paths</h2>
          <p>Read the role and drive context before choosing your emphasis.</p>
        </div>
        <div className="roadmap-company-list">
          {ROADMAP_CATALOG.companies.map((company) => (
            <Link
              href={`/roadmap/${company.slug}`}
              className="roadmap-company-card"
              key={company.slug}
            >
              <h3>{company.name}</h3>
              <div>
                <p>{company.summary}</p>
                <span>
                  {company.tracks.map((track) => track.title).join(" / ")}
                </span>
              </div>
              <span className="roadmap-open-label">
                Open roadmap <ArrowUpRight size={18} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section
        className="roadmap-section"
        id="shared-foundation"
        aria-labelledby="foundation-title"
      >
        <div className="roadmap-section-head">
          <h2 id="foundation-title">The shared foundation</h2>
          <p>
            General preparation recommendation. Work in order or revisit a weak
            area.
          </p>
        </div>
        <p className="roadmap-workload-note">
          Workload ranges suggest focused practice sessions, not days to
          placement. Try a manageable session of about 25 to 45 minutes and
          adjust for your starting point. Reading a stage does not record
          completion.
        </p>
        <RoadmapWorkspaceNotice />
        <StudyStages stages={ROADMAP_CATALOG.foundation} path="/roadmap" />
      </section>
      <aside className="roadmap-end-note">
        <h2>Keep your work connected</h2>
        <p>
          Practice problems in the{" "}
          <Link href="/problems">Problems Tracker</Link>, revisit{" "}
          <Link href="/core-cs">Core CS</Link>, and keep your explanations in
          the <Link href="/notes">Notes Library</Link>. Only tasks you choose to
          save enter your workspace. This guide has no separate progress
          tracker.
        </p>
      </aside>
    </div>
  );
}
