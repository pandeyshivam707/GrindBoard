import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PAGES } from "@/data/navigation";
import { PROBLEMS } from "@/data/problems";

export function Placeholder({
  slug,
  problemId,
}: {
  slug: string;
  problemId?: string;
}) {
  const page = PAGES.find((page) => page.href === `/${slug}`);
  if (!page) return null;
  const Icon = page.icon;
  const problem = slug === "problems"
    ? PROBLEMS.find((item) => item.id === problemId)
    : undefined;
  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Room to grow
          </div>
          <h1>{page.label}</h1>
          <p>{page.description}</p>
        </div>
      </div>
      <section className="placeholder-panel panel">
        <div className="placeholder-icon">
          <Icon size={32} strokeWidth={1.3} />
        </div>
        <span className="subtle-chip">Coming in a future phase</span>
        <h2>Good things take a little focus.</h2>
        <p>
          We’re building Grindboard one thoughtful step at a time.
          <br />
          Your dashboard is ready to help you make progress today.
        </p>
        {problem && (
          <div className="found-problem">
            <span className={`tag ${problem.difficulty.toLowerCase()}`}>
              {problem.difficulty}
            </span>
            <b>{problem.title}</b>
            <span>{problem.topic}</span>
            <a
              href={problem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="link-label"
            >
              Practice on LeetCode <ArrowUpRight size={14} />
            </a>
          </div>
        )}
        <Link href="/dashboard" className="button button-dark">
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>
      </section>
    </>
  );
}
