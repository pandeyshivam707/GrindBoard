"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { aggregateActivity } from "@/lib/calculations/dashboard";
import { calendarDays, dateFromKey } from "@/lib/calculations/dates";
import type { DateKey, Workspace } from "@/types/workspace";

const COLORS = [
  "#e8efe7",
  "#ccebd0",
  "#a9dead",
  "#75c98b",
  "#2c9a62",
  "#145638",
];

export function ActivityPanel({
  workspace,
  today,
}: {
  workspace: Workspace;
  today: DateKey;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState(33);
  const [selected, setSelected] = useState<DateKey | null>(null);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWeeks(
        entry.contentRect.width >= 550
          ? 33
          : entry.contentRect.width >= 420
            ? 26
            : entry.contentRect.width >= 300
              ? 18
              : 13,
      ),
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const activity = useMemo(
    () => aggregateActivity(workspace.events, today),
    [workspace.events, today],
  );
  const days = calendarDays(today, weeks);
  const monthLabels = Array.from({ length: weeks }, (_, week) => {
    const day = days[week * 7];
    const previous = week ? dateFromKey(days[(week - 1) * 7]).getMonth() : -1;
    return dateFromKey(day).getMonth() !== previous
      ? dateFromKey(day).toLocaleDateString(undefined, { month: "short" })
      : "";
  }).map((label, index, labels) => {
    const next = labels.findIndex(
      (value, nextIndex) => nextIndex > index && !!value,
    );
    return next > index && next - index < 3 ? "" : label;
  });
  const describe = (day: string) => {
    const events = activity.get(day) ?? [];
    const breakdown = [
      ["task", "study tasks"],
      ["solve", "DSA solves"],
      ["revision", "reviews"],
    ]
      .map(
        ([kind, label]) =>
          `${events.filter((event) => event.kind === kind).length} ${label}`,
      )
      .join(", ");
    return `${dateFromKey(day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" })}: ${events.length} ${events.length === 1 ? "activity" : "activities"}${events.length ? ` · ${breakdown}` : " · A little progress starts with one step."}`;
  };
  return (
    <section
      className="panel activity-panel"
      id="activity"
      aria-labelledby="activity-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="activity-heading">Show up. Repeat.</h2>
          <p>Your activity over the last {weeks} weeks</p>
        </div>
        <span className="subtle-chip">
          {dateFromKey(today).getFullYear()}
          <ChevronRight size={13} />
        </span>
      </div>
      <div className="heatmap-container" ref={container}>
        <div className="heatmap-scroll">
          <div
            className="months"
            style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}
          >
            {monthLabels.map((label, index) => (
              <span key={index}>{label}</span>
            ))}
          </div>
          <div className="heatmap">
            <div className="weekdays" aria-hidden="true">
              <span>M</span>
              <span>W</span>
              <span>F</span>
            </div>
            <div
              className="heat-cells"
              role="group"
              aria-label={`${weeks}-week study activity calendar`}
              style={{
                gridTemplateColumns: `repeat(${weeks}, minmax(11px, 1fr))`,
              }}
            >
              {days.map((day) => {
                const count = activity.get(day)?.length ?? 0;
                const future = day > today;
                return (
                  <button
                    key={day}
                    className={`heat-cell ${future ? "future" : ""}`}
                    style={{ backgroundColor: COLORS[Math.min(count, 5)] }}
                    title={future ? `${day}: future date` : describe(day)}
                    aria-label={future ? `${day}: future date` : describe(day)}
                    aria-disabled={future}
                    onMouseEnter={() => {
                      if (!future) setSelected(day);
                    }}
                    onMouseLeave={() => setSelected(null)}
                    onFocus={() => {
                      if (!future) setSelected(day);
                    }}
                    onBlur={() => setSelected(null)}
                    onClick={() => {
                      if (!future) setSelected(day);
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
        <div className="heat-legend">
          <span>Less</span>
          {COLORS.map((color) => (
            <i key={color} style={{ background: color }} />
          ))}
          <span>More</span>
        </div>
        <p
          className={`heat-detail ${selected ? "visible" : ""}`}
          aria-live="polite"
        >
          {selected
            ? describe(selected)
            : "Focus or hover a day to explore your study activity."}
        </p>
      </div>
    </section>
  );
}
