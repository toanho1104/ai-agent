"use client";
import Link from "next/link";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { TaskCard } from "@/components/task/TaskCard";
import { useUI } from "@/components/ui-state";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import { completionSeries, upcomingForUser } from "@/lib/stats";
import type { Activity, AppData } from "@/lib/types";
import { useCurrentUser, useFmt, useLoaded } from "@/store/hooks";
import { CompletionChart } from "./CompletionChart";
import { KpiCards } from "./KpiCards";

export function recentActivity(d: AppData, n = 8): Activity[] {
  return [...d.activity].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, n);
}

export function DashboardView() {
  const d = useLoaded();
  const user = useCurrentUser();
  const fmt = useFmt();
  const ui = useUI();
  const series = completionSeries(d, fmt.today, 14);
  const upcoming = upcomingForUser(d, user.id, fmt.today, 7);
  const recent = recentActivity(d, 8);
  const nowDate = now();
  return (
    <div>
      <PageHeader title="Dashboard" description={`Welcome back, ${user.name.split(" ")[0]}.`} />
      <div className="flex flex-col gap-6">
        <KpiCards />
        <Card>
          <CardHeader title="Completed per day" description="Last 14 days" />
          <div className="p-5"><CompletionChart series={series} dateFormat={d.settings.dateFormat} /></div>
        </Card>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Due in the next 7 days" description="Your open tasks" />
            <div className="p-5">
              {upcoming.length === 0 ? (
                <EmptyState title="Nothing due this week" description="Tasks assigned to you with a due date in the next 7 days appear here." />
              ) : (
                <ul className="flex flex-col gap-3" aria-label="Upcoming tasks">
                  {upcoming.map((t) => (
                    <li key={t.id}><TaskCard task={t} onOpen={(task) => ui.openTaskForm({ taskId: task.id })} /></li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Recent activity" actions={<Link href="/activity" className="text-[13px] text-primary hover:underline">View all</Link>} />
            <div className="p-5">
              {recent.length === 0 ? (
                <EmptyState title="No activity yet" description="Changes to tasks and projects will show up here." />
              ) : (
                <ul className="flex flex-col divide-y divide-border" aria-label="Recent activity">
                  {recent.map((a) => (
                    <li key={a.id} className="flex items-baseline justify-between gap-4 py-2 text-sm">
                      <span>{a.message}</span>
                      <time dateTime={a.at} className="shrink-0 text-xs text-muted">{relativeTime(a.at, nowDate)}</time>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
