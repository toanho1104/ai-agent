"use client";
import Link from "next/link";
import { Loaded } from "@/components/app/Loaded";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/clock";
import { completionsPerDay, computeKpis, upcomingTasks, type DayCount } from "@/lib/stats";
import { streak, weekTrend } from "@/lib/insights";
import { formatDueDate, taskCode } from "@/lib/tasks";

export default function DashboardPage() {
  return (
    <Loaded>
      {(data) => {
        const today = todayISO();
        const k = computeKpis(data, today);
        const upcoming = upcomingTasks(data, today);
        const chart = completionsPerDay(data.tasks, today, 14);
        const kpis = [
          { id: "kpi-open", label: "Open tasks", value: k.open },
          { id: "kpi-overdue", label: "Overdue", value: k.overdue },
          { id: "kpi-done-7d", label: "Done in last 7 days", value: k.done7d },
          { id: "kpi-active-projects", label: "Active projects", value: k.activeProjects },
        ];
        return (
          <div className="space-y-6">
            <PageHeader title="Dashboard" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kpis.map((c) => (
                <Card key={c.id} data-testid={c.id} className="p-5">
                  <p className="text-[13px] text-muted">{c.label}</p>
                  <p data-testid="kpi-value" className={`mt-1 text-2xl font-semibold ${c.id === "kpi-overdue" && c.value > 0 ? "text-danger" : ""}`}>{c.value}</p>
                </Card>
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Due in the next 7 days" description="Your open tasks" />
                <div className="p-5">
                  {upcoming.length === 0 ? (
                    <EmptyState title="Nothing due this week" description="You have no open tasks due in the next 7 days." />
                  ) : (
                    <ul className="divide-y divide-border">
                      {upcoming.map((t) => {
                        const code = taskCode(t, data.projects.find((p) => p.id === t.projectId));
                        return (
                          <li key={t.id} data-testid="upcoming-item">
                            <Link href={`/tasks/${t.id}`} className="flex items-center justify-between gap-3 py-2 hover:underline">
                              <span className="min-w-0 truncate"><span className="font-mono text-[13px] text-muted">{code}</span> {t.title}</span>
                              <span className="shrink-0 text-[13px] text-muted">{formatDueDate(t.dueDate)}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </Card>
              <Card>
                <CardHeader title="Completed per day" description={`Last 14 days · streak ${streak(data.tasks, today)} · trend ${weekTrend(data.tasks, today)}`} />
                <div className="p-5"><CompletionChart days={chart} /></div>
              </Card>
            </div>
          </div>
        );
      }}
    </Loaded>
  );
}

function CompletionChart({ days }: { days: DayCount[] }) {
  const W = 420, H = 180, padL = 24, padB = 22, padT = 12;
  const max = Math.max(1, ...days.map((d) => d.count));
  const slot = (W - padL) / days.length;
  const bw = slot * 0.65;
  const ch = H - padB - padT;
  const total = days.reduce((s, d) => s + d.count, 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tasks completed per day over the last 14 days, ${total} in total`} className="h-auto w-full" data-testid="completion-chart">
      {[0, max].map((v) => {
        const y = padT + ch - (v / max) * ch;
        return (
          <g key={v}>
            <line x1={padL} x2={W} y1={y} y2={y} stroke="var(--border)" strokeWidth={1} />
            <text x={padL - 6} y={y + 4} textAnchor="end" fontSize={10} fill="var(--muted)">{v}</text>
          </g>
        );
      })}
      {days.map((d, i) => {
        const h = (d.count / max) * ch;
        const x = padL + i * slot + (slot - bw) / 2;
        return (
          <g key={d.date}>
            <rect data-testid="chart-bar" data-date={d.date} data-count={d.count} role="img" aria-label={`${d.date}: ${d.count} completed`}
              x={x} y={padT + ch - h} width={bw} height={h} rx={2} fill="var(--primary)">
              <title>{`${d.date}: ${d.count} completed`}</title>
            </rect>
            {i % 2 === 1 || i === days.length - 1 ? <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize={9} fill="var(--muted)">{d.date.slice(5)}</text> : null}
          </g>
        );
      })}
    </svg>
  );
}
