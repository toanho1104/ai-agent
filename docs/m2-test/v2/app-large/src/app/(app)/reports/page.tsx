"use client";
import { DigestCard } from "@/components/app/DigestCard";
import { Loaded } from "@/components/app/Loaded";
import { ReportsSummary } from "@/components/app/ReportsSummary";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { MONTH_NAMES } from "@/lib/calendar";
import { todayISO } from "@/lib/clock";
import { lateTasks, worstDelay } from "@/lib/reports/burndown";
import { weekBounds } from "@/lib/reports/velocity";
import { taskCode } from "@/lib/tasks";
import type { ISODate } from "@/lib/types";

function periodLabel(from: ISODate, to: ISODate): string {
  const day = (d: ISODate) => Number(d.slice(8, 10));
  const month = (d: ISODate) => MONTH_NAMES[Number(d.slice(5, 7)) - 1]!.slice(0, 3);
  const year = (d: ISODate) => d.slice(0, 4);
  if (year(from) !== year(to)) return `${day(from)} ${month(from)} ${year(from)} – ${day(to)} ${month(to)} ${year(to)}`;
  if (month(from) !== month(to)) return `${day(from)} ${month(from)} – ${day(to)} ${month(to)} ${year(to)}`;
  return `${day(from)}–${day(to)} ${month(to)} ${year(to)}`;
}

export default function ReportsPage() {
  const today = todayISO();
  return (
    <Loaded>
      {(data) => {
        const week = weekBounds(today, data.settings.weekStartsOn);
        const late = lateTasks(data.tasks, today);
        return (
          <div className="space-y-6">
            <PageHeader title="Reports" description={periodLabel(week.from, week.to)} />
            <ReportsSummary data={data} />
            <DigestCard data={data} today={today} />
            <Card>
              <CardHeader title="Late tasks" description={late.length ? `Worst delay: ${worstDelay(data.tasks, today)} days` : "Nothing is late"} />
              <ul className="p-5 text-sm">
                {late.map((t) => <li key={t.id} data-testid="late-task">{taskCode(t, data.projects.find((p) => p.id === t.projectId))} {t.title}</li>)}
              </ul>
            </Card>
          </div>
        );
      }}
    </Loaded>
  );
}
