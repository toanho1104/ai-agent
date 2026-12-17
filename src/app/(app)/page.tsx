"use client";
import Link from "next/link";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { CompletionChart } from "@/components/app/CompletionChart";
import { DueDate, StatusBadge, useTaskCode } from "@/components/app/shared";
import { now, todayISO } from "@/lib/clock";
import { addDays, relativeTime } from "@/lib/dates";
import { completionByDay, kpis } from "@/lib/stats";
import { useDB, useMe } from "@/lib/store";

export default function DashboardPage() {
  const d = useDB();
  const me = useMe();
  const code = useTaskCode();
  const today = todayISO();
  const k = kpis(d, today, now());
  const days = completionByDay(d.tasks, today, 14);
  const upcoming = d.tasks
    .filter((t) => t.assigneeId === me.id && t.status !== "done" && t.dueDate && t.dueDate >= today && t.dueDate <= addDays(today, 7))
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const recent = [...d.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const cards = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review" },
    { label: "Overdue tasks", value: k.overdue, href: "/tasks?due=overdue", danger: k.overdue > 0 },
    { label: "Done in last 7 days", value: k.doneLast7, href: "/tasks?status=done" },
    { label: "Active projects", value: k.activeProjects, href: "/projects" },
  ];
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${me.name.split(" ")[0]}.`} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <CardHeader title="Completed per day" description="Tasks completed in the last 14 days" />
        <div className="p-5"><CompletionChart days={days} /></div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Due in the next 7 days" description="Your open tasks" />
          {upcoming.length === 0 ? (
            <div className="p-5"><EmptyState title="Nothing due soon" description="Tasks assigned to you with a due date this week will show up here." /></div>
          ) : (
            <ul className="divide-y divide-border">
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <Link href={`/tasks/${t.id}`} className="block truncate font-medium hover:underline"><span className="mr-2 text-muted">{code(t)}</span>{t.title}</Link>
                    <span className="text-[13px] text-muted"><DueDate date={t.dueDate} overdue={false} /></span>
                  </div>
                  <StatusBadge status={t.status} />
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
            <ul className="divide-y divide-border">
              {recent.map((a) => (
                <li key={a.id} className="px-5 py-3 text-sm">
                  <p>{a.message}</p>
                  <p className="text-[13px] text-muted">{relativeTime(a.at, now())}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
