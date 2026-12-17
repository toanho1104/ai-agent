"use client";
import Link from "next/link";
import { ActivityList } from "@/components/app/ActivityList";
import { DueDate, useCode } from "@/components/app/bits";
import { useApp } from "@/components/app/context";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { addDays } from "@/lib/dates";
import { completionsPerDay, kpis } from "@/lib/stats";

function CompletionChart({ points }: { points: Array<{ date: string; count: number }> }) {
  const { fmt } = useApp();
  const max = Math.max(1, ...points.map((p) => p.count));
  const W = 560, H = 160, bw = W / points.length;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="Tasks completed per day over the last 14 days" className="w-full">
        {points.map((p, i) => {
          const h = (p.count / max) * H;
          return (
            <g key={p.date}>
              <rect x={i * bw + 4} y={H - h} width={bw - 8} height={Math.max(h, p.count ? 2 : 1)} rx={3} className={p.count ? "fill-primary" : "fill-border"}>
                <title>{`${fmt(p.date)}: ${p.count} completed`}</title>
              </rect>
              {p.count ? <text x={i * bw + bw / 2} y={H - h - 4} textAnchor="middle" className="fill-text text-[10px]">{p.count}</text> : null}
              <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" className="fill-muted text-[9px]">{p.date.slice(8)}</text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>Tasks completed per day</caption>
        <thead><tr><th>Date</th><th>Completed</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.date}><td>{fmt(p.date)}</td><td>{p.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const { data, me, today } = useApp();
  const code = useCode();
  const k = kpis(data.tasks, data.projects, today);
  const cards = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review" },
    { label: "Overdue", value: k.overdue, href: "/tasks?due=overdue", danger: k.overdue > 0 },
    { label: "Done in last 7 days", value: k.doneLast7, href: "/tasks?status=done" },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  const upcoming = data.tasks
    .filter((t) => t.assigneeId === me.id && t.status !== "done" && t.dueDate && t.dueDate >= today && t.dueDate <= addDays(today, 7))
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}.`} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-lg focus-visible:outline-offset-2">
            <Card className="p-5 hover:bg-surface-2">
              <p className="text-[13px] text-muted">{c.label}</p>
              <p className={`mt-1 text-2xl font-semibold ${c.danger ? "text-danger" : ""}`}>{c.value}</p>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="mb-6">
        <CardHeader title="Completed per day" description="Last 14 days" />
        <div className="p-5"><CompletionChart points={completionsPerDay(data.tasks, today, 14)} /></div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Due in the next 7 days" description="Your tasks" />
          {upcoming.length === 0 ? <div className="p-5"><EmptyState title="Nothing due soon" description="Tasks assigned to you with a due date this week appear here." /></div> : (
            <ul className="divide-y divide-border">
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <Link href={`/tasks/${t.id}`} className="truncate hover:underline"><span className="mr-2 font-mono text-xs text-muted">{code(t)}</span>{t.title}</Link>
                  <span className="shrink-0 text-[13px]"><DueDate task={t} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" actions={<Link href="/activity" className="text-[13px] text-primary hover:underline">View all</Link>} />
          {data.activity.length === 0 ? <div className="p-5"><EmptyState title="No activity yet" /></div> : <ActivityList items={[...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)} />}
        </Card>
      </div>
    </>
  );
}
