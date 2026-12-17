"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, PageHeader, cn } from "@/components/ui";
import { monthGrid, parseISODate, toISODate } from "@/lib/dates";
import { taskCode } from "@/lib/filters";
import { useDB, useUI } from "@/components/app/context";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX = 3;

export default function CalendarPage() {
  const { data, today } = useDB();
  const ui = useUI();
  const t0 = parseISODate(today);
  const [ym, setYm] = useState({ y: t0.getFullYear(), m: t0.getMonth() });
  const ws = data.settings.weekStartsOn;
  const weeks = monthGrid(ym.y, ym.m, ws);
  const shift = (n: number) => setYm((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const heads = Array.from({ length: 7 }, (_, i) => DOW[(ws + i) % 7]!);
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <>
      <PageHeader title="Calendar" description={`${MONTHS[ym.m]} ${ym.y}`} actions={<>
        <Button variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>←</Button>
        <Button variant="secondary" onClick={() => setYm({ y: t0.getFullYear(), m: t0.getMonth() })}>Today</Button>
        <Button variant="secondary" aria-label="Next month" onClick={() => shift(1)}>→</Button>
      </>} />
      <div role="grid" aria-label={`${MONTHS[ym.m]} ${ym.y}`} className="overflow-x-auto rounded-lg border border-border bg-surface">
        <div className="grid min-w-[720px] grid-cols-7 border-b border-border bg-surface-2" role="row">
          {heads.map((h) => <div key={h} role="columnheader" className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{h}</div>)}
        </div>
        {weeks.map((w) => (
          <div key={w[0]} role="row" className="grid min-w-[720px] grid-cols-7">
            {w.map((day) => {
              const inMonth = parseISODate(day).getMonth() === ym.m;
              const ts = data.tasks.filter((t) => t.dueDate === day);
              const shown = expanded === day ? ts : ts.slice(0, MAX);
              return (
                <div key={day} role="gridcell" className={cn("min-h-28 border-b border-r border-border p-1.5", !inMonth && "bg-surface-2/50 text-muted")}>
                  <button type="button" onClick={() => ui.openTask({ dueDate: day })} aria-label={`New task on ${day}`} className={cn("mb-1 flex size-6 items-center justify-center rounded-full text-xs hover:bg-surface-2", day === today && "bg-primary text-primary-fg hover:bg-primary")}>{Number(day.slice(8))}</button>
                  <ul className="space-y-1">
                    {shown.map((t) => {
                      const p = data.projects.find((x) => x.id === t.projectId);
                      return (
                        <li key={t.id}>
                          <Link href={`/tasks/${t.id}`} title={t.title} className={cn("flex items-center gap-1 truncate rounded-sm border-l-4 bg-surface-2 px-1.5 py-0.5 text-xs text-text hover:bg-border", t.status === "done" && "line-through opacity-70")} style={{ borderLeftColor: p?.color }}>
                            <span className="truncate">{taskCode(t, data.projects)} {t.title}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  {ts.length > MAX ? <button type="button" className="mt-1 text-xs text-primary hover:underline" onClick={() => setExpanded(expanded === day ? null : day)}>{expanded === day ? "Show less" : `+${ts.length - MAX} more`}</button> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Click a task to open it, or a day number to create a task due that day. Today is {toISODate(t0)}.</p>
    </>
  );
}
