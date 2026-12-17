"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { completionPerDay, computeKpis } from "@/lib/stats";
import { addDays, relativeTime } from "@/lib/dates";
import { taskCode } from "@/lib/ops";
import { BarChart } from "@/components/app/BarChart";
import { DueDate, PriorityBadge, UserAvatar } from "@/components/app/common";

function Kpi({ label, value, href, hint }: { label: string; value: number; href: string; hint: string }) {
  return (
    <Link href={href} className="block rounded-lg border border-border bg-surface p-5 shadow-sm hover:bg-surface-2" aria-label={`${label}: ${value}. ${hint}`}>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </Link>
  );
}

export default function DashboardPage() {
  const { data, me, today } = useApp();
  const kpis = useMemo(() => computeKpis(data, today), [data, today]);
  const chart = useMemo(() => completionPerDay(data.tasks, today, 14), [data.tasks, today]);
  const upcoming = useMemo(() => {
    const to = addDays(today, 7);
    return data.tasks.filter((t) => t.assigneeId === me.id && t.status !== "done" && t.dueDate && t.dueDate >= today && t.dueDate <= to).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  }, [data.tasks, me.id, today]);
  const recent = data.activity.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);

  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}.`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Open tasks" value={kpis.open} href="/tasks?status=todo,in_progress,review" hint="Not done yet" />
        <Kpi label="Overdue" value={kpis.overdue} href="/tasks?due=overdue" hint="Due before today" />
        <Kpi label="Done in last 7 days" value={kpis.doneLast7} href="/tasks?status=done" hint="Completed tasks" />
        <Kpi label="Active projects" value={kpis.activeProjects} href="/projects" hint="Not archived" />
      </div>
      <Card className="mt-6">
        <CardHeader title="Completed per day" description="Last 14 days" />
        <div className="p-5"><BarChart data={chart} label="Tasks completed per day over the last 14 days" /></div>
      </Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Due in the next 7 days" description="Your open tasks" />
          {upcoming.length === 0 ? (
            <div className="p-5"><EmptyState title="Nothing due soon" description="Tasks assigned to you that are due this week show up here." /></div>
          ) : (
            <ul>
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 last:border-b-0">
                  <div className="min-w-0">
                    <Link href={`/tasks/${t.id}`} className="block truncate font-medium hover:underline">{t.title}</Link>
                    <span className="font-mono text-xs text-muted">{taskCode(data, t)}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-[13px]"><PriorityBadge priority={t.priority} /><DueDate task={t} /></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" actions={<Link href="/activity" className="text-[13px] text-primary hover:underline">View all</Link>} />
          {recent.length === 0 ? (
            <div className="p-5"><EmptyState title="No activity yet" /></div>
          ) : (
            <ul>
              {recent.map((a) => (
                <li key={a.id} className="flex items-start gap-3 border-b border-border px-5 py-3 last:border-b-0">
                  <UserAvatar user={data.users.find((u) => u.id === a.actorId)} size={24} />
                  <div className="min-w-0 text-[13px]">
                    {a.taskId && data.tasks.some((t) => t.id === a.taskId) ? <Link href={`/tasks/${a.taskId}`} className="hover:underline">{a.message}</Link> : <span>{a.message}</span>}
                    <p className="text-xs text-muted">{relativeTime(a.at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
