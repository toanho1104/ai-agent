"use client";
import Link from "next/link";
import { useState } from "react";
import { Loaded } from "@/components/app/Loaded";
import { Button, Checkbox, cn, EmptyState, PageHeader } from "@/components/ui";
import { addMonths, MONTH_NAMES, monthGrid, monthOf, tasksByDueDate, weekdayLabels, type MonthRef } from "@/lib/calendar";
import { todayISO } from "@/lib/clock";
import { isOverdue, taskCode } from "@/lib/tasks";
import { CalendarLegend } from "./CalendarLegend";

const MAX_PER_DAY = 3;

export default function CalendarPage() {
  const today = todayISO();
  const [month, setMonth] = useState<MonthRef>(() => monthOf(today));
  const [showDone, setShowDone] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <>
      <PageHeader title="Calendar" />
      <CalendarLegend />
      <Loaded>
        {(data) => {
          const tasks = data.tasks.filter((t) => showDone || t.status !== "done");
          const byDate = tasksByDueDate(tasks);
          const ws = data.settings.weekStartsOn === 1 ? 1 : 0;
          const days = monthGrid(month, ws);
          const monthPrefix = `${month.year}-${String(month.month + 1).padStart(2, "0")}`;
          const inMonthCount = [...byDate].filter(([d]) => d.startsWith(monthPrefix)).reduce((n, [, l]) => n + l.length, 0);
          const undated = tasks.filter((t) => !t.dueDate && t.status !== "done").length;
          const go = (m: MonthRef) => { setMonth(m); setExpanded(null); };
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                  <Button variant="secondary" size="sm" aria-label="Previous month" data-testid="calendar-prev" onClick={() => go(addMonths(month, -1))}>‹</Button>
                  <Button variant="secondary" size="sm" aria-label="Next month" data-testid="calendar-next" onClick={() => go(addMonths(month, 1))}>›</Button>
                  <Button variant="secondary" size="sm" data-testid="calendar-today" onClick={() => go(monthOf(today))}>Today</Button>
                </div>
                <h2 data-testid="calendar-title" aria-live="polite" className="text-[15px] font-semibold">{MONTH_NAMES[month.month]} {month.year}</h2>
                <Checkbox className="ml-auto text-[13px] text-muted" label="Show completed" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
              </div>
              {inMonthCount === 0 ? <p className="text-[13px] text-muted">No tasks are due in {MONTH_NAMES[month.month]} {month.year}.</p> : null}
              <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-7 border-b border-border bg-surface-2">
                    {weekdayLabels(ws).map((w) => <div key={w} className="px-2 py-2 text-xs font-medium text-muted">{w}</div>)}
                  </div>
                  <div className="grid grid-cols-7">
                    {days.map((day, i) => {
                      const list = byDate.get(day.date) ?? [];
                      const open = expanded === day.date;
                      const shown = open ? list : list.slice(0, MAX_PER_DAY);
                      const isToday = day.date === today;
                      return (
                        <div
                          key={day.date}
                          data-testid="calendar-day"
                          data-date={day.date}
                          aria-current={isToday ? "date" : undefined}
                          className={cn("min-h-28 border-border p-1.5", i % 7 !== 6 && "border-r", i < days.length - 7 && "border-b", !day.inMonth && "bg-bg")}
                        >
                          <div className={cn("mb-1 flex size-6 items-center justify-center rounded-full text-xs", isToday ? "bg-primary font-medium text-primary-fg" : day.inMonth ? "text-text" : "text-muted")}>
                            {Number(day.date.slice(8))}
                          </div>
                          <ul className="space-y-1">
                            {shown.map((t) => {
                              const project = data.projects.find((p) => p.id === t.projectId);
                              const overdue = isOverdue(t, today);
                              const done = t.status === "done";
                              return (
                                <li key={t.id}>
                                  <Link
                                    href={`/tasks/${t.id}`}
                                    data-testid="calendar-task"
                                    title={`${taskCode(t, project)} ${t.title}${overdue ? " (overdue)" : done ? " (done)" : ""}`}
                                    className={cn("block truncate rounded-sm bg-surface-2 px-1.5 py-0.5 text-xs hover:underline", overdue ? "text-danger" : done ? "text-muted line-through" : "text-text")}
                                  >
                                    {overdue ? <span className="sr-only">Overdue: </span> : null}
                                    {done ? <span aria-hidden>✓ </span> : null}
                                    <span className="font-mono">{taskCode(t, project)}</span> {t.title}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                          {list.length > MAX_PER_DAY ? (
                            <button type="button" onClick={() => setExpanded(open ? null : day.date)} className="mt-1 rounded-sm px-1 text-xs text-muted hover:text-text">
                              {open ? "Show less" : `+${list.length - MAX_PER_DAY} more`}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              {undated ? <p className="text-[13px] text-muted">{undated} open {undated === 1 ? "task has" : "tasks have"} no due date and {undated === 1 ? "isn't" : "aren't"} shown. <Link href="/tasks" className="underline">View all tasks</Link></p> : null}
              {data.tasks.length === 0 ? <EmptyState title="No tasks yet" description="Tasks with due dates will appear here." /> : null}
            </div>
          );
        }}
      </Loaded>
    </>
  );
}
