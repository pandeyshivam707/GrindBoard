import Image from "next/image";
import "@/styles/landing.css";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CodeXml,
  ExternalLink,
  Flame,
  HardDrive,
  RefreshCcw,
} from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { PublicNavigation } from "@/components/landing/public-navigation";
import snapshot from "@/components/landing/demo-snapshot.json";
import { PROBLEMS } from "@/data/problems";
import { createWorkspace } from "@/data/workspaces";
import {
  aggregateActivity,
  dashboardStats,
  topicProgress,
} from "@/lib/calculations/dashboard";
import { calendarDays } from "@/lib/calculations/dates";
import { REVIEW_INTERVALS } from "@/lib/calculations/revision";

export const metadata = {
  title: { absolute: "Grindboard — Less planning. More progress." },
  description:
    "Track DSA, build consistency, and prepare for interviews in one focused workspace. Explore the real dashboard, task tracking, and scheduled revision. Progress stays in your browser.",
};

// A fixed, explicitly labeled demo snapshot. Never load or change personal workspace state.
const demo = createWorkspace("demo", snapshot.date);
const stats = dashboardStats(demo, snapshot.date);
const topics = topicProgress(demo, snapshot.date);
const activity = aggregateActivity(demo.events, snapshot.date);
const activityDays = calendarDays(snapshot.date, 26);
const activityColors = [
  "#e8efe7",
  "#ccebd0",
  "#a9dead",
  "#75c98b",
  "#2c9a62",
  "#145638",
];
const sampleProblems = [
  PROBLEMS[0],
  PROBLEMS.find(
    (problem) =>
      problem.id === "longest-substring-without-repeating-characters",
  )!,
  PROBLEMS.find((problem) => problem.id === "binary-search")!,
];

export default function HomePage() {
  return (
    <div className="landing-page">
      <a className="skip-link" href="#landing-main">
        Skip to content
      </a>
      <PublicNavigation />
      <main id="landing-main" tabIndex={-1}>
        <section
          className="landing-hero landing-container"
          aria-labelledby="landing-heading"
        >
          <div className="landing-kicker">
            <span />
            Your interview preparation workspace
          </div>
          <div className="landing-hero-grid">
            <h1 id="landing-heading">
              Less planning.
              <br />
              <em>More</em> progress.
            </h1>
            <div className="landing-hero-copy">
              <p>
                Track DSA, build consistency, and prepare for interviews in one
                focused workspace.
              </p>
              <Link href="/dashboard" className="button button-dark">
                Open Workspace <ArrowUpRight size={18} />
              </Link>
              <a href="#features" className="landing-text-link">
                Explore Features <ArrowDown size={15} />
              </a>
              <small>No account needed. Just a place to begin.</small>
            </div>
          </div>
        </section>

        <section
          id="preview"
          className="landing-preview landing-container"
          aria-labelledby="preview-heading"
          tabIndex={-1}
        >
          <div className="landing-preview-caption">
            <h2 id="preview-heading">
              <span className="landing-section-index">01 /</span> A little
              structure. A clearer day.
            </h2>
            <span className="landing-demo-label">
              <span />
              Real dashboard · Demo workspace
            </span>
          </div>
          <figure className="landing-product-frame">
            <div className="landing-frame-toolbar">
              <span className="landing-frame-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>grindboard / your daily workspace</span>
              <span className="landing-frame-status">
                <span />A focused place to prepare
              </span>
            </div>
            <div className="landing-preview-window">
              <picture>
                <source
                  media="(max-width: 600px)"
                  srcSet="/images/dashboard-demo-mobile.webp"
                  width={390}
                  height={800}
                />
                <Image
                  src="/images/dashboard-demo.webp"
                  alt="Actual Grindboard dashboard with study tasks, solved-problem statistics, activity heatmap, topic progress, and scheduled reviews in Demo Workspace."
                  width={1600}
                  height={1080}
                  sizes="(max-width: 1400px) 92vw, 1320px"
                  unoptimized
                  fetchPriority="high"
                  className="landing-preview-image"
                />
              </picture>
            </div>
            <figcaption>
              <span>
                Made for the work you do <em>every day.</em>
              </span>
              <a
                href="/images/dashboard-demo.webp"
                target="_blank"
                rel="noopener noreferrer"
              >
                View full-size demo <ArrowUpRight size={14} />
              </a>
            </figcaption>
          </figure>
          <div className="landing-preview-note">
            <span>Actual product. Illustrative sample progress.</span>
            <span>
              Tasks <i /> Revision <i /> Consistency
            </span>
          </div>
        </section>

        <section
          id="features"
          className="landing-features landing-container"
          aria-labelledby="features-heading"
          tabIndex={-1}
        >
          <div className="landing-section-heading">
            <div>
              <span className="landing-kicker">A little less scattered</span>
              <h2 id="features-heading">
                Your effort deserves
                <br />a little <em>direction.</em>
              </h2>
            </div>
            <p>
              Keep the next step clear, the things you learn close, and your
              progress in perspective.
            </p>
          </div>
          <article
            className="landing-feature landing-solve"
            aria-labelledby="solve-heading"
          >
            <div className="landing-feature-copy">
              <span className="landing-feature-number">
                01 — FIND YOUR FOCUS
              </span>
              <h3 id="solve-heading">
                Solve with
                <br />
                <em>direction.</em>
              </h3>
              <p>
                Turn “I should practice” into a concrete next step. Add a
                catalog problem to today’s focus, or create a task of your own.
              </p>
              <ul>
                <li>
                  <Check size={15} />
                  {PROBLEMS.length} curated problems, organized by topic
                </li>
                <li>
                  <Check size={15} />
                  Unique solves reflected in topic progress
                </li>
                <li>
                  <Check size={15} />
                  Direct links to external practice platforms
                </li>
              </ul>
              <p className="landing-scope-note">
                Start with tasks and search on the dashboard. The full Problems
                library is coming in a future phase.
              </p>
            </div>
            <div className="landing-problem-example">
              <div className="landing-example-header">
                <span>
                  <CodeXml size={17} />A plan you can actually start
                </span>
                <span className="landing-demo-label">Demo</span>
              </div>
              <div className="landing-topic-tags">
                <span>Arrays & Hashing</span>
                <span>Strings</span>
                <span>Binary Search</span>
              </div>
              <div className="landing-example-problems">
                {sampleProblems.map((problem) => {
                  const complete = demo.tasks.some(
                    (task) => task.problemId === problem.id && task.completedOn,
                  );
                  return (
                    <div className="landing-example-problem" key={problem.id}>
                      <span
                        className={`landing-example-check ${complete ? "complete" : ""}`}
                        aria-hidden="true"
                      >
                        {complete && <Check size={12} />}
                      </span>
                      <div>
                        <b>
                          {problem.id ===
                          "longest-substring-without-repeating-characters"
                            ? "Longest Substring"
                            : problem.title}
                        </b>
                        <small>{problem.topic}</small>
                      </div>
                      <span
                        className={`landing-difficulty ${problem.difficulty.toLowerCase()}`}
                      >
                        {problem.difficulty}
                      </span>
                      <a
                        href={problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Practice ${problem.title} on LeetCode (new tab)`}
                      >
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  );
                })}
              </div>
              <div className="landing-example-footer">
                <span>
                  {demo.tasks.filter((task) => task.completedOn).length} of{" "}
                  {demo.tasks.length} demo tasks done
                </span>
                <span>
                  One question at a time <ArrowRight size={14} />
                </span>
              </div>
            </div>
          </article>

          <article
            className="landing-feature landing-recall"
            aria-labelledby="recall-heading"
          >
            <div className="landing-recall-visual">
              <div className="landing-example-header">
                <span>
                  <RefreshCcw size={17} />
                  Give it another thought.
                </span>
                <span className="landing-demo-label">Demo</span>
              </div>
              <div className="landing-review-example">
                <span className="landing-review-mark">
                  <RefreshCcw size={22} />
                </span>
                <div>
                  <span className="landing-small-label">
                    A REVIEW TO COME BACK TO
                  </span>
                  <b>Binary Search</b>
                  <small>Binary Search · Easy</small>
                </div>
                <span className="landing-review-due">
                  Scheduled
                  <br />
                  for review
                </span>
              </div>
              <div className="landing-interval-label">
                A simple rhythm for revisiting a problem
              </div>
              <ol className="landing-intervals">
                {REVIEW_INTERVALS.map((days, index) => (
                  <li key={days}>
                    <span className={index === 0 ? "first" : ""}>{days}</span>
                    <small>{days === 1 ? "day" : "days"}</small>
                  </li>
                ))}
              </ol>
              <div className="landing-review-footnote">
                <Check size={14} />
                Completed reviews update the next review date.
              </div>
            </div>
            <div className="landing-feature-copy">
              <span className="landing-feature-number">
                02 — KEEP WHAT CLICKS
              </span>
              <h3 id="recall-heading">
                Remember what
                <br />
                you <em>learn.</em>
              </h3>
              <p>
                Solving it once is a start. Make room to revisit the approach,
                explain it again, and keep moving forward.
              </p>
              <p>
                Dashboard reviews follow a clear 1, 3, 7, 14, and 30-day
                schedule. See what’s due and record completed reviews right from
                your dashboard.
              </p>
              <span className="landing-inline-note">
                <RefreshCcw size={15} />
                Practice. Recall. Keep going.
              </span>
            </div>
          </article>

          <article
            className="landing-consistency"
            aria-labelledby="consistency-heading"
          >
            <div className="landing-feature-copy">
              <span className="landing-feature-number">
                03 — NOTICE THE SMALL WINS
              </span>
              <h3 id="consistency-heading">
                See your
                <br />
                <em>consistency.</em>
              </h3>
              <p>
                A day of focused practice counts. See your study streak, weekly
                goal, and topic progress in one honest view.
              </p>
              <span className="landing-consistency-note">
                <span />
                Progress from completed work, never just opening the app.
              </span>
            </div>
            <div className="landing-consistency-example">
              <div className="landing-consistency-stats">
                <div>
                  <span>
                    <Flame size={15} />
                    Current streak
                  </span>
                  <b>
                    {stats.current}
                    <small> days</small>
                  </b>
                </div>
                <div>
                  <span>Weekly goal</span>
                  <b>
                    {stats.weeklySolved}
                    <small> / {stats.weeklyGoal}</small>
                  </b>
                </div>
                <span className="landing-demo-label">Demo workspace</span>
              </div>
              <div className="landing-mini-activity">
                <div>
                  <b>Show up. Repeat.</b>
                  <span>Study activity · sample history</span>
                </div>
                <div
                  className="landing-mini-heatmap"
                  role="img"
                  aria-label="Study activity from the actual demo dataset, with darker green cells indicating more completed study actions."
                >
                  {activityDays.map((date) => (
                    <span
                      key={date}
                      style={{
                        backgroundColor:
                          activityColors[
                            Math.min(activity.get(date)?.length ?? 0, 5)
                          ],
                        opacity: date > snapshot.date ? 0.25 : 1,
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="landing-mini-topics">
                {topics.slice(0, 2).map((topic) => (
                  <div key={topic.name}>
                    <span>{topic.name}</span>
                    <div>
                      <i style={{ width: `${topic.percentage}%` }} />
                    </div>
                    <b>{topic.percentage}%</b>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </section>

        <section
          id="how-it-works"
          className="landing-how landing-container"
          aria-labelledby="how-heading"
          tabIndex={-1}
        >
          <div className="landing-section-heading">
            <div>
              <span className="landing-kicker">
                A rhythm, not a rigid routine
              </span>
              <h2 id="how-heading">
                Less to manage.
                <br />
                More to <em>build on.</em>
              </h2>
            </div>
            <p>Three small steps. A practice you can return to.</p>
          </div>
          <ol className="landing-steps">
            {[
              [
                "Choose your focus",
                "Pick a problem or create a study task.",
                "A clear next step.",
              ],
              [
                "Practice and track",
                "Record completed work and build consistency.",
                "The small wins count.",
              ],
              [
                "Review and improve",
                "Return to problems when revision is due.",
                "Keep what you learn.",
              ],
            ].map(([title, description, note], index) => (
              <li key={title}>
                <div>
                  <span>0{index + 1}</span>
                  {index < 2 && <ArrowRight size={22} aria-hidden="true" />}
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                <small>{note}</small>
              </li>
            ))}
          </ol>
        </section>

        <section
          className="landing-closing landing-container"
          aria-labelledby="closing-heading"
        >
          <div>
            <span className="landing-kicker">
              A little progress is a big deal
            </span>
            <h2 id="closing-heading">
              Make today <em>count.</em>
            </h2>
            <p>Your next interview is built one practice session at a time.</p>
          </div>
          <div>
            <Link href="/dashboard" className="button button-lime">
              Start preparing <ArrowUpRight size={18} />
            </Link>
            <span>
              <HardDrive size={14} />
              Progress is stored locally in your browser.
              <br />
              No accounts or cloud sync in this version.
            </span>
          </div>
        </section>
      </main>
      <footer className="public-footer landing-container">
        <div className="public-footer-main">
          <div>
            <Brand />
            <p>
              A focused workspace for DSA,
              <br />
              revision, and interview preparation.
            </p>
          </div>
          <nav aria-label="Footer navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#preview">Preview</a>
            <Link href="/dashboard">
              Open Workspace <ArrowUpRight size={13} />
            </Link>
          </nav>
        </div>
        <div className="public-footer-bottom">
          <span>One focused session at a time.</span>
          <a
            href="https://github.com/pandeyshivam707/GrindBoard"
            target="_blank"
            rel="noopener noreferrer"
          >
            <CodeXml size={15} />
            View the project on GitHub
            <ArrowUpRight size={13} />
          </a>
        </div>
      </footer>
    </div>
  );
}
