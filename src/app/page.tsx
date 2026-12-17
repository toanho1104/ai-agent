"use client";
import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { addDays, relativeTime } from "@/lib/dates";
import { taskCode } from "@/lib/filters";
import { completionByDay, dashboardKpis } from "@/lib/stats";
import { BarChart } from "@/components/app/BarChart";
import { useDB } from "@/components/app/context";
import { DueText, PriorityBadge } from "@/components/tasks/bits";

export default function Dashboard() {
  const { data, me, today, now } = useDB();
  const k = dashboardKpis(data.tasks, data.projects, today, now());
  const cards = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review" },
    { label: "Overdue", value: k.overdue, href: "/tasks?due=overdue", tone: k.overdue ? "text-danger" : "" },
    { label: "Done in last 7 days", value: k.doneWeek, href: "/tasks?status=done" },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  const upcoming = data.tasks
    .filter((t) => t.assigneeId === me.id && t.status !== "done" && t.dueDate && t.dueDate >= today && t.dueDate <= addDays(today, 7))
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const recent = [...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-lg border border-border bg-surface p-5 shadow-sm hover:bg-surface-2">
            <p className="text-[13px] text-muted">{c.label}</p>
            <p className={`mt-1 text-3xl font-semibold ${c.tone ?? ""}`}>{c.value}</p>
          </Link>
        ))}
      </div>
      <Card className="mb-6">
        <CardHeader title="Completed per day" description="Last 14 days" />
        <div className="p-5"><BarChart data={completionByDay(data.tasks, today, 14)} dateFormat={data.settings.dateFormat} /></div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Due in the next 7 days" description="Your tasks" />
          {upcoming.length === 0 ? <div className="p-5"><EmptyState title="Nothing due soon" description="You have no tasks due in the next 7 days." /></div> : (
            <ul className="divide-y divide-border">
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <Link href={`/tasks/${t.id}`} className="hover:underline"><span className="font-mono text-xs text-muted">{taskCode(t, data.projects)}</span> {t.title}</Link>
                  <span className="flex items-center gap-2 text-[13px]"><PriorityBadge priority={t.priority} /><DueText task={t} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" actions={<Link href="/activity" className="text-[13px] text-primary hover:underline">View all</Link>} />
          {recent.length === 0 ? <div className="p-5"><EmptyState title="No activity yet" /></div> : (
            <ul className="divide-y divide-border">
              {recent.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                  <span>{a.message}</span><Badge className="shrink-0">{relativeTime(a.at, now())}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
