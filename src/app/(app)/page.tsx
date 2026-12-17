"use client";
import Link from "next/link";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { useApp } from "@/components/app/AppProvider";
import { DueDate, PriorityBadge, taskCodeOf } from "@/components/app/common";
import { now } from "@/lib/clock";
import { addDays, relativeTime } from "@/lib/dates";
import { completionPerDay, kpis } from "@/lib/stats";

function CompletionChart({ points }: { points: Array<{ date: string; count: number }> }) {
  const max = Math.max(1, ...points.map((p) => p.count));
  const W = 560, H = 160, pad = 24, bw = (W - pad * 2) / points.length;
  const summary = `Tasks completed per day over the last 14 days: ${points.reduce((s, p) => s + p.count, 0)} in total.`;
  return (
    <div className="p-5">
      <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label={summary} className="h-auto w-full">
        <line x1={pad} x2={W - pad} y1={H} y2={H} className="stroke-border" strokeWidth={1} />
        {points.map((p, i) => {
          const h = (p.count / max) * (H - 20);
          const x = pad + i * bw + bw * 0.15;
          return (
            <g key={p.date}>
              <rect x={x} y={H - h} width={bw * 0.7} height={h} rx={3} className="fill-primary" aria-label={`${p.date}: ${p.count} completed`}>
                <title>{`${p.date}: ${p.count} completed`}</title>
              </rect>
              {p.count > 0 ? <text x={x + bw * 0.35} y={H - h - 4} textAnchor="middle" className="fill-text text-[10px]">{p.count}</text> : null}
              {i % 2 === 1 || i === points.length - 1 ? <text x={x + bw * 0.35} y={H + 14} textAnchor="middle" className="fill-muted text-[10px]">{p.date.slice(5)}</text> : null}
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>Tasks completed per day</caption>
        <thead><tr><th>Date</th><th>Completed</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.date}><td>{p.date}</td><td>{p.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export default function DashboardPage() {
  const { data, me, today, fmt } = useApp();
  const k = kpis(data, today);
  const cards = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review" },
    { label: "Overdue tasks", value: k.overdue, href: "/tasks?due=overdue", danger: k.overdue > 0 },
    { label: "Done in last 7 days", value: k.doneLast7, href: "/tasks?status=done" },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  const upcoming = data.tasks
    .filter((t) => t.assigneeId === me.id && t.status !== "done" && t.dueDate && t.dueDate >= today && t.dueDate <= addDays(today, 7))
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const recent = [...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const points = completionPerDay(data.tasks, today, 14);
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}.`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-lg border border-border bg-surface p-5 shadow-sm hover:bg-surface-2">
            <p className="text-[13px] text-muted">{c.label}</p>
            <p className={`mt-1 text-2xl font-semibold ${c.danger ? "text-danger" : ""}`}>{c.value}</p>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader title="Completed per day" description="Last 14 days" />
          <CompletionChart points={points} />
        </Card>
        <Card>
          <CardHeader title="Due in the next 7 days" description="Your tasks" />
          <div className="p-5">
            {upcoming.length === 0 ? <EmptyState title="Nothing due soon" description="You have no open tasks due in the next 7 days." /> : (
              <ul className="flex flex-col divide-y divide-border">
                {upcoming.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                    <Link href={`/tasks/${t.id}`} className="min-w-0 truncate hover:underline"><span className="text-muted">{taskCodeOf(data, t)}</span> {t.title}</Link>
                    <span className="flex shrink-0 items-center gap-2 text-[13px]"><PriorityBadge priority={t.priority} /><DueDate task={t} today={today} fmt={fmt} /></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Recent activity" actions={<Link href="/activity" className="text-[13px] text-primary hover:underline">View all</Link>} />
          <div className="p-5">
            {recent.length === 0 ? <EmptyState title="No activity yet" /> : (
              <ul className="flex flex-col divide-y divide-border">
                {recent.map((a) => (
                  <li key={a.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <span>{a.message}</span>
                    <span className="shrink-0 text-xs text-muted">{relativeTime(a.at, now())}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
