"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, PageHeader, cn } from "@/components/ui";
import { useUi } from "@/components/app/UiProvider";
import { todayISO } from "@/lib/clock";
import { monthGrid, parseISO } from "@/lib/dates";
import { useDB } from "@/lib/store";

const MAX_PER_DAY = 3;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function CalendarPage() {
  const d = useDB();
  const ui = useUi();
  const today = todayISO();
  const [cursor, setCursor] = useState(() => { const t = parseISO(todayISO()); return { y: t.getFullYear(), m: t.getMonth() }; });
  const [expanded, setExpanded] = useState<string | null>(null);
  const ws = d.settings.weekStartsOn;
  const weeks = monthGrid(cursor.y, cursor.m, ws);
  const names = [...DAY_NAMES.slice(ws), ...DAY_NAMES.slice(0, ws)];
  const shift = (n: number) => setCursor((c) => { const dt = new Date(c.y, c.m + n, 1); return { y: dt.getFullYear(), m: dt.getMonth() }; });
  const byDate = new Map<string, typeof d.tasks>();
  for (const t of d.tasks) if (t.dueDate) byDate.set(t.dueDate, [...(byDate.get(t.dueDate) ?? []), t]);
  const activeProjects = d.projects.some((p) => p.status === "active");

  return (
    <>
      <PageHeader
        title="Calendar"
        description={`${MONTHS[cursor.m]} ${cursor.y}`}
        actions={
          <>
            <Button variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>←</Button>
            <Button variant="secondary" onClick={() => { const t = parseISO(today); setCursor({ y: t.getFullYear(), m: t.getMonth() }); }}>Today</Button>
            <Button variant="secondary" aria-label="Next month" onClick={() => shift(1)}>→</Button>
          </>
        }
      />
      <div role="grid" aria-label={`${MONTHS[cursor.m]} ${cursor.y}`} className="overflow-x-auto rounded-lg border border-border bg-surface">
        <div className="min-w-[720px]">
          <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-2">
            {names.map((n) => <div key={n} role="columnheader" className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{n}</div>)}
          </div>
          {weeks.map((week, wi) => (
            <div key={wi} role="row" className="grid grid-cols-7">
              {week.map((date) => {
                const tasks = byDate.get(date) ?? [];
                const inMonth = parseISO(date).getMonth() === cursor.m;
                const showAll = expanded === date;
                const visible = showAll ? tasks : tasks.slice(0, MAX_PER_DAY);
                return (
                  <div
                    key={date}
                    role="gridcell"
                    onClick={(e) => { if (e.target === e.currentTarget && activeProjects) ui.newTask({ dueDate: date }); }}
                    className={cn("min-h-28 border-b border-r border-border p-1.5 last:border-r-0", !inMonth && "bg-bg text-muted", activeProjects && "cursor-pointer")}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", date === today && "bg-primary font-semibold text-primary-fg")} aria-current={date === today ? "date" : undefined}>{Number(date.slice(8))}</span>
                      <button type="button" disabled={!activeProjects} aria-label={`New task on ${date}`} onClick={() => ui.newTask({ dueDate: date })} className="rounded-sm px-1 text-muted opacity-60 hover:bg-surface-2 hover:opacity-100 focus-visible:opacity-100">+</button>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {visible.map((t) => {
                        const p = d.projects.find((x) => x.id === t.projectId);
                        return (
                          <li key={t.id}>
                            <Link
                              href={`/tasks/${t.id}`}
                              title={`${p?.key}-${t.number} ${t.title}`}
                              className={cn("block truncate rounded-sm px-1.5 py-0.5 text-xs font-medium text-white hover:opacity-90", t.status === "done" && "line-through opacity-60")}
                              style={{ background: p?.color }}
                            >
                              {t.title}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                    {tasks.length > MAX_PER_DAY ? (
                      <button type="button" onClick={() => setExpanded(showAll ? null : date)} className="mt-1 text-xs text-primary hover:underline">{showAll ? "Show less" : `+${tasks.length - MAX_PER_DAY} more`}</button>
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
