"use client";
import Link from "next/link";
import { Avatar, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppContext";
import { TaskLink, StatusBadge } from "@/components/TaskBits";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import { dueSoon } from "@/lib/filters";
import { completionByDay, dashboardKpis } from "@/lib/stats";

function CompletionChart({ points, fmt }: { points: Array<{ date: string; count: number }>; fmt: (d: string) => string }) {
  const max = Math.max(1, ...points.map((p) => p.count));
  const W = 560, H = 160, pad = 24, bw = (W - pad) / points.length;
  const total = points.reduce((a, p) => a + p.count, 0);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={`Tasks completed per day over the last 14 days, ${total} in total`} className="w-full">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={W} y1={H - f * (H - 12)} y2={H - f * (H - 12)} className="stroke-border" strokeWidth="1" />
            <text x={pad - 6} y={H - f * (H - 12) + 4} textAnchor="end" className="fill-muted" fontSize="10">{Math.round(max * f)}</text>
          </g>
        ))}
        {points.map((p, i) => {
          const h = (p.count / max) * (H - 12);
          return (
            <g key={p.date}>
              <rect x={pad + i * bw + 4} y={H - h} width={bw - 8} height={h} rx="3" className="fill-primary">
                <title>{`${fmt(p.date)}: ${p.count} completed`}</title>
              </rect>
              {i % 2 === 0 || i === points.length - 1 ? <text x={pad + i * bw + bw / 2} y={H + 14} textAnchor="middle" className="fill-muted" fontSize="9">{p.date.slice(8)}</text> : null}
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

export default function DashboardPage() {
  const app = useApp();
  const { data, today, me, fmt } = app;
  const k = dashboardKpis(data, today, now());
  const points = completionByDay(data.tasks, today);
  const mine = dueSoon(data.tasks.filter((t) => t.assigneeId === me.id), today, 7);
  const recent = [...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const cards = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review" },
    { label: "Overdue", value: k.overdue, href: "/tasks?due=overdue", danger: k.overdue > 0 },
    { label: "Done in last 7 days", value: k.doneLast7, href: "/tasks?status=done" },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}.`} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-lg border border-border bg-surface p-5 shadow-sm hover:bg-surface-2">
            <p className="text-[13px] text-muted">{c.label}</p>
            <p className={`mt-1 text-2xl font-semibold ${c.danger ? "text-danger" : ""}`}>{c.value}</p>
          </Link>
        ))}
      </div>
      <Card className="mb-6">
        <CardHeader title="Completed per day" description="Last 14 days" />
        <div className="p-5"><CompletionChart points={points} fmt={fmt} /></div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Due in the next 7 days" description={`Assigned to ${me.name}`} />
          <div className="p-5">
            {mine.length === 0 ? <EmptyState title="Nothing due soon" description="You have no open tasks due in the next 7 days." /> : (
              <ul className="flex flex-col gap-3">
                {mine.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3">
                    <TaskLink task={t} />
                    <span className="flex shrink-0 items-center gap-2"><StatusBadge status={t.status} /><span className="text-[13px] text-muted">{fmt(t.dueDate)}</span></span>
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
              <ul className="flex flex-col gap-3">
                {recent.map((a) => {
                  const u = app.users.get(a.actorId);
                  return (
                    <li key={a.id} className="flex items-start gap-3 text-sm">
                      {u ? <Avatar name={u.name} color={u.color} size={24} /> : <Badge>?</Badge>}
                      <div><p>{a.message}</p><p className="text-xs text-muted">{relativeTime(a.at, now())}</p></div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
