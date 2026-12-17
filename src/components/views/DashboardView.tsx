"use client";
import Link from "next/link";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { TaskListItem } from "@/components/tasks/TaskListItem";
import { now } from "@/lib/clock";
import { kpis, upcomingFor } from "@/lib/dashboard";
import { formatDate, relativeTime, todayISO } from "@/lib/dates";
import { serializeFilters, type TaskFilters } from "@/lib/filters";
import { completionsPerDay } from "@/lib/stats";
import { useAppData } from "@/lib/store";
import type { DateFormat } from "@/lib/types";

const BASE: TaskFilters = { q: "", status: [], priority: [], assignee: null, labels: [], project: null, due: "" };
const tasksHref = (f: Partial<TaskFilters>) => `/tasks?${serializeFilters({ ...BASE, ...f })}`;

function CompletionChart({ points, format }: { points: { date: string; count: number }[]; format: DateFormat }) {
  const W = 560, H = 180, pad = { l: 28, r: 8, t: 8, b: 24 };
  const max = Math.max(1, ...points.map((p) => p.count));
  const slot = (W - pad.l - pad.r) / points.length;
  const total = points.reduce((a, p) => a + p.count, 0);
  const y = (n: number) => pad.t + (H - pad.t - pad.b) * (1 - n / max);
  return (
    <div className="p-4">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bar chart: ${total} tasks completed in the last ${points.length} days, peak ${max} per day`} className="h-auto w-full text-primary">
        <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} className="stroke-border" />
        <text x={pad.l - 4} y={y(max) + 4} textAnchor="end" fontSize="10" className="fill-muted">{max}</text>
        <text x={pad.l - 4} y={y(0)} textAnchor="end" fontSize="10" className="fill-muted">0</text>
        {points.map((p, i) => (
          <rect key={p.date} x={pad.l + i * slot + slot * 0.15} width={slot * 0.7} y={y(p.count)} height={y(0) - y(p.count)} rx={2} className="fill-primary" />
        ))}
        <text x={pad.l} y={H - 6} fontSize="10" className="fill-muted">{formatDate(points[0]!.date, format)}</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" fontSize="10" className="fill-muted">{formatDate(points.at(-1)!.date, format)}</text>
      </svg>
      <table className="sr-only">
        <caption>Tasks completed per day</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Completed</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.date}><td>{formatDate(p.date, format)}</td><td>{p.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function DashboardView() {
  const data = useAppData()!;
  const today = todayISO();
  const k = kpis(data, today);
  const fmt = data.settings.dateFormat;
  const upcoming = upcomingFor(data, data.settings.currentUserId, today, 7);
  const recent = [...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const cards = [
    { label: "Open tasks", value: k.open, href: tasksHref({ status: ["todo", "in_progress", "review"] }) },
    { label: "Overdue", value: k.overdue, href: tasksHref({ due: "overdue" }) },
    { label: "Done last 7 days", value: k.doneLast7, href: tasksHref({ status: ["done"] }) },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  return (
    <>
      <PageHeader title="Dashboard" />
      <ul className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className="block rounded-lg border border-border bg-surface p-4 shadow-sm hover:border-primary">
              <span className="text-xs text-muted">{c.label}</span>
              <span className="mt-1 block text-2xl font-semibold">{c.value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader title="Completed tasks" description="Last 14 days" />
          <CompletionChart points={completionsPerDay(data, today, 14)} format={fmt} />
        </Card>
        <Card>
          <CardHeader title="Due in the next 7 days" />
          {upcoming.length ? (
            <ul>{upcoming.map((t) => <TaskListItem key={t.id} data={data} task={t} today={today} />)}</ul>
          ) : <div className="p-4"><EmptyState title="Nothing due soon" description="Tasks assigned to you and due within a week appear here." /></div>}
        </Card>
        <Card>
          <CardHeader title="Recent activity" />
          {recent.length ? (
            <ul>
              {recent.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-sm last:border-b-0">
                  {a.taskId && data.tasks.some((t) => t.id === a.taskId) ? <Link href={`/tasks/${a.taskId}`} className="hover:text-primary hover:underline">{a.message}</Link> : <span>{a.message}</span>}
                  <time dateTime={a.at} className="shrink-0 text-xs text-muted">{relativeTime(a.at, now())}</time>
                </li>
              ))}
            </ul>
          ) : <div className="p-4"><EmptyState title="No activity yet" /></div>}
        </Card>
      </div>
    </>
  );
}
