"use client";
import Link from "next/link";
import { ActivityList } from "@/components/app/ActivityList";
import { useData, useMe, useToday } from "@/components/app/AppProvider";
import { BarChart } from "@/components/app/BarChart";
import { DueDate, PriorityBadge, useTaskCode } from "@/components/app/TaskBits";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { nextSevenDays } from "@/lib/filters";
import { completionPerDay, computeKpis } from "@/lib/stats";

export function Dashboard() {
  const data = useData();
  const me = useMe();
  const today = useToday();
  const code = useTaskCode();
  const k = computeKpis(data, today);
  const cards = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review" },
    { label: "Overdue tasks", value: k.overdue, href: "/tasks?due=overdue", danger: k.overdue > 0 },
    { label: "Done in last 7 days", value: k.doneLast7, href: "/tasks?status=done" },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  const upcoming = nextSevenDays(data.tasks, me.id, today);
  const recent = [...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}.`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-lg focus-visible:outline-offset-2">
            <Card className="p-5 transition-colors hover:bg-surface-2">
              <p className="text-[13px] text-muted">{c.label}</p>
              <p className={`mt-1 text-3xl font-semibold ${c.danger ? "text-danger" : ""}`}>{c.value}</p>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="mb-6">
        <CardHeader title="Tasks completed" description="Per day, last 14 days" />
        <div className="p-5"><BarChart data={completionPerDay(data.tasks, today, 14)} label="Tasks completed per day" /></div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Due in the next 7 days" description="Your open tasks" />
          {upcoming.length === 0 ? <div className="p-5"><EmptyState title="Nothing due soon" description="Tasks assigned to you with a due date in the next 7 days show up here." /></div> : (
            <ul className="divide-y divide-border">
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <Link href={`/tasks/${t.id}`} className="min-w-0 truncate hover:underline"><span className="mr-2 font-mono text-xs text-muted">{code(t)}</span>{t.title}</Link>
                  <span className="flex shrink-0 items-center gap-2"><PriorityBadge priority={t.priority} /><DueDate task={t} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" actions={<Link href="/activity" className="text-[13px] text-primary hover:underline">View all</Link>} />
          {recent.length === 0 ? <div className="p-5"><EmptyState title="No activity yet" /></div> : <ActivityList items={recent} />}
        </Card>
      </div>
    </>
  );
}
