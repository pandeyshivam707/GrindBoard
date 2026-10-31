"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CodeXml,
  Flame,
  Flag,
  RefreshCcw,
  Zap,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useLocalClock } from "@/hooks/use-local-clock";
import { dashboardStats } from "@/lib/calculations/dashboard";
import { dateFromKey } from "@/lib/calculations/dates";
import { TasksPanel } from "./tasks-panel";
import { ActivityPanel } from "./activity-panel";
import { TopicPanel } from "./topic-panel";
import { RevisionPanel } from "./revision-panel";
import { TaskDialog } from "./task-dialog";
import type { StudyTask } from "@/types/workspace";

export function Dashboard() {
  const { workspace } = useWorkspace();
  const { today, hour } = useLocalClock();
  const [taskDialog, setTaskDialog] = useState<{
    task: StudyTask | null;
  } | null>(null);
  if (!workspace || !today) return null;
  const stats = dashboardStats(workspace, today);
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const continuePracticing = () => {
    const next = workspace.tasks.find((task) => !task.completedOn);
    if (!next) {
      setTaskDialog({ task: null });
      return;
    }
    if (next.url) {
      window.open(next.url, "_blank", "noopener,noreferrer");
      return;
    }
    document.getElementById(`task-${next.id}`)?.scrollIntoView({
      block: "center",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    document.getElementById(`task-${next.id}`)?.focus({ preventScroll: true });
  };
  return (
    <div className="dashboard-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            <time dateTime={today}>
              {dateFromKey(today).toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
            {workspace.mode === "demo" && (
              <span className="demo-indicator">Demo workspace</span>
            )}
          </div>
          <h1>
            Your prep, <em>in motion.</em>
          </h1>
          <p>
            {greeting}
            {workspace.displayName ? `, ${workspace.displayName}` : ""}. A
            little progress every day adds up.
          </p>
        </div>
        <button
          className="button button-dark continue-button"
          onClick={continuePracticing}
        >
          <Zap size={17} />
          Continue practicing
          <ArrowRight size={17} />
        </button>
      </div>
      <div className="stat-grid" aria-label="Your preparation statistics">
        <Link href="/problems" className="stat-card">
          <div className="stat-top">
            Problems solved
            <span className="stat-symbol mint">
              <CodeXml size={19} />
            </span>
          </div>
          <div className="stat-number" data-testid="solved-count">
            {stats.solved}
            <span className="slash"> / {stats.total}</span>
          </div>
          <div className="stat-foot">
            {stats.personalTotal
              ? `Curated ${stats.curatedSolved} / ${stats.curatedTotal} · Personal ${stats.personalSolved} / ${stats.personalTotal}`
              : `+ ${stats.weeklySolved} first solved this week`}
          </div>
        </Link>
        <a href="#activity" className="stat-card" data-testid="streak-card">
          <div className="stat-top">
            Current streak
            <span className="stat-symbol orange">
              <Flame size={19} />
            </span>
          </div>
          <div className="stat-number">
            {stats.current}
            <span className="metric-tail">
              {" "}
              {stats.current === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="stat-foot">
            Your longest: {stats.longest} {stats.longest === 1 ? "day" : "days"}
          </div>
        </a>
        <a href="#reviews" className="stat-card">
          <div className="stat-top">
            Revision due
            <span className="stat-symbol blue">
              <RefreshCcw size={19} />
            </span>
          </div>
          <div className="stat-number">
            {String(stats.due).padStart(2, "0")}
          </div>
          <div className="stat-foot">
            {stats.overdue
              ? `${stats.overdue} overdue · start with these`
              : "A little recall goes a long way"}
          </div>
        </a>
        <Link
          href="/settings#weekly-goal"
          className="stat-card"
          data-testid="weekly-goal-card"
        >
          <div className="stat-top">
            Weekly goal
            <span className="stat-symbol lime">
              <Flag size={19} />
            </span>
          </div>
          <div className="stat-number">
            {stats.weeklySolved}
            <span className="slash"> / {stats.weeklyGoal}</span>
          </div>
          <div className="stat-foot">
            {stats.weeklyPercentage}% of your weekly target
          </div>
        </Link>
      </div>
      <div className="dash-grid">
        <TasksPanel
          onEdit={(task) => setTaskDialog({ task })}
          onAdd={() => setTaskDialog({ task: null })}
        />
        <ActivityPanel workspace={workspace} today={today} />
      </div>
      <div className="dash-bottom">
        <TopicPanel workspace={workspace} today={today} />
        <RevisionPanel
          key={workspace.mode}
          workspace={workspace}
          today={today}
        />
      </div>
      <p className="dashboard-footer">
        <span>
          {workspace.mode === "demo"
            ? "You’re exploring sample data. Switch to Fresh workspace to start your own journey."
            : "Your confirmed progress is saved to your account. Every small step counts."}
        </span>
        <Link href="/settings">
          Workspace settings <ArrowRight size={12} />
        </Link>
      </p>
      {taskDialog && (
        <TaskDialog
          key={`${workspace.mode}:${taskDialog.task?.id ?? "new"}`}
          task={taskDialog.task}
          onClose={() => setTaskDialog(null)}
        />
      )}
    </div>
  );
}
