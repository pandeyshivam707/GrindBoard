"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { dashboardStats } from "@/lib/calculations/dashboard";
type Stats = ReturnType<typeof dashboardStats>;
export function ProblemsProgressBanner({
  stats,
  archived,
}: {
  stats: Stats;
  archived: number;
}) {
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const overall = Number(((stats.solved / stats.total) * 100).toFixed(1));
  const bars = [
    {
      label: "Curated",
      solved: stats.curatedSolved,
      total: stats.curatedTotal,
    },
    {
      label: "Personal",
      solved: stats.personalSolved,
      total: stats.personalTotal,
    },
  ];
  return (
    <section className="problems-banner" aria-label="Catalog progress">
      <div className="problems-banner-copy">
        <span>Your practice, your pace</span>
        <h2>
          Patterns over memorization<span>.</span>
        </h2>
        <p>
          Focus on understanding, track what you solve, and return to what needs
          practice.
        </p>
        <dl className="problems-banner-stats">
          {[
            { label: "Curated", value: stats.curatedTotal },
            { label: "Personal", value: stats.personalTotal },
            { label: "Overall solved", value: stats.solved },
            { label: "Overall complete", value: `${overall}%` },
          ].map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button
        type="button"
        className="problems-progress-toggle"
        aria-expanded={breakdownOpen}
        aria-controls="catalog-progress-breakdown"
        onClick={() => setBreakdownOpen(!breakdownOpen)}
      >
        Progress breakdown <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div
        id="catalog-progress-breakdown"
        className="problems-progress-summary"
        data-expanded={breakdownOpen}
      >
        <h3>Your progress</h3>
        {bars.map((bar) => (
          <div className="problems-progress-item" key={bar.label}>
            <div>
              <span>{bar.label}</span>
              <b>
                {bar.solved} / {bar.total}
              </b>
            </div>
            <div
              className="problems-mini-progress"
              role="progressbar"
              aria-label={`${bar.label} completion`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={
                bar.total ? Math.round((bar.solved / bar.total) * 100) : 0
              }
            >
              <span
                style={{
                  width: `${bar.total ? (bar.solved / bar.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        ))}
        <p>
          {archived
            ? `Overall totals include ${archived} archived personal question${archived === 1 ? "" : "s"}.`
            : "One question at a time."}
        </p>
      </div>
    </section>
  );
}
