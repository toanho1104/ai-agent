"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, cn, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";
import { addDays, MONTH_NAMES, parseISODate, startOfWeek, toISODate } from "@/lib/dates";
import { taskCode } from "@/lib/ops";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_PER_DAY = 3;

export default function CalendarPage() {
  const { data, today } = useApp();
  const { openTaskForm } = useUi();
  const ws = data.settings.weekStartsOn;
  const [cursor, setCursor] = useState(() => today.slice(0, 7)); // YYYY-MM
  const [expanded, setExpanded] = useState<string | null>(null);
  const [year, month] = cursor.split("-").map(Number) as [number, number];

  const weeks = useMemo(() => {
    const first = `${cursor}-01`;
    const start = startOfWeek(first, ws);
    const daysInMonth = new Date(year, month, 0).getDate();
    const lastDay = `${cursor}-${String(daysInMonth).padStart(2, "0")}`;
    const out: string[][] = [];
    for (let d = start; d <= lastDay || out.length === 0; ) {
      const row = Array.from({ length: 7 }, (_, i) => addDays(d, i));
      out.push(row);
      d = addDays(d, 7);
    }
    return out;
  }, [cursor, ws, year, month]);

  const byDay = useMemo(() => {
    const m = new Map<string, typeof data.tasks>();
    for (const t of data.tasks) if (t.dueDate) m.set(t.dueDate, [...(m.get(t.dueDate) ?? []), t]);
    return m;
  }, [data]);

  const shift = (n: number) => {
    const d = new Date(year, month - 1 + n, 1);
    setCursor(toISODate(d).slice(0, 7));
    setExpanded(null);
  };
  const headers = Array.from({ length: 7 }, (_, i) => DAYS[(i + ws) % 7]!);

  return (
    <>
      <PageHeader
        title={`${MONTH_NAMES[month - 1]} ${year}`}
        actions={
          <>
            <Button variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>←</Button>
            <Button variant="secondary" onClick={() => { setCursor(today.slice(0, 7)); setExpanded(null); }}>Today</Button>
            <Button variant="secondary" aria-label="Next month" onClick={() => shift(1)}>→</Button>
          </>
        }
      />
      <div className="overflow-x-auto">
        <div role="grid" aria-label={`${MONTH_NAMES[month - 1]} ${year}`} className="min-w-[640px] overflow-hidden rounded-lg border border-border bg-surface">
          <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-2">
            {headers.map((h) => <div key={h} role="columnheader" className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{h}</div>)}
          </div>
          {weeks.map((week) => (
            <div key={week[0]} role="row" className="grid grid-cols-7">
              {week.map((day) => {
                const inMonth = day.startsWith(cursor);
                const tasks = byDay.get(day) ?? [];
                const shown = expanded === day ? tasks : tasks.slice(0, MAX_PER_DAY);
                const d = parseISODate(day);
                return (
                  <div key={day} role="gridcell" onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.empty) openTaskForm({ dueDate: day }); }} className={cn("min-h-28 border-b border-r border-border p-1.5 last:border-r-0", !inMonth && "bg-surface-2/50")}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className={cn("flex size-6 items-center justify-center rounded-full text-xs", day === today ? "bg-primary font-semibold text-primary-fg" : inMonth ? "text-text" : "text-muted")}>{d.getDate()}</span>
                      <button type="button" aria-label={`New task on ${day}`} onClick={() => openTaskForm({ dueDate: day })} className="rounded px-1.5 text-muted hover:bg-surface-2 hover:text-text">+</button>
                    </div>
                    <ul className="space-y-1">
                      {shown.map((t) => {
                        const project = data.projects.find((p) => p.id === t.projectId);
                        return (
                          <li key={t.id}>
                            <Link
                              href={`/tasks/${t.id}`}
                              title={`${taskCode(data, t)} ${t.title}`}
                              className={cn("block truncate rounded-sm border-l-4 bg-surface-2 px-1.5 py-0.5 text-xs hover:bg-border", t.status === "done" && "text-muted line-through")}
                              style={{ borderLeftColor: project?.color }}
                            >
                              {t.title}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                    {tasks.length > MAX_PER_DAY ? (
                      <button type="button" onClick={() => setExpanded(expanded === day ? null : day)} className="mt-1 text-xs text-primary hover:underline">
                        {expanded === day ? "Show less" : `+${tasks.length - MAX_PER_DAY} more`}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
