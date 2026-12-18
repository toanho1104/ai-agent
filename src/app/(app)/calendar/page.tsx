"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, PageHeader, cn } from "@/components/ui";
import { useApp, useUi } from "@/components/AppContext";
import { addDays, fmtISO, parseISODate, startOfWeek } from "@/lib/dates";

const MAX_VISIBLE = 3;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarPage() {
  const app = useApp();
  const { openTaskForm } = useUi();
  const t0 = parseISODate(app.today);
  const [cursor, setCursor] = useState({ y: t0.getFullYear(), m: t0.getMonth() });
  const [expanded, setExpanded] = useState<string | null>(null);
  const first = fmtISO(new Date(cursor.y, cursor.m, 1));
  const gridStart = startOfWeek(first, app.weekStartsOn);
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const offset = Math.round((parseISODate(first).getTime() - parseISODate(gridStart).getTime()) / 86400000);
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const header = Array.from({ length: 7 }, (_, i) => DAY_NAMES[(app.weekStartsOn + i) % 7]!);
  const title = new Date(cursor.y, cursor.m, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
  const shift = (n: number) => setCursor((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  return (
    <>
      <PageHeader
        title="Calendar"
        description={title}
        actions={<><Button variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>‹</Button><Button variant="secondary" onClick={() => setCursor({ y: t0.getFullYear(), m: t0.getMonth() })}>Today</Button><Button variant="secondary" aria-label="Next month" onClick={() => shift(1)}>›</Button></>}
      />
      <div role="grid" aria-label={title} className="overflow-x-auto rounded-lg border border-border bg-surface">
        <div className="grid min-w-[700px] grid-cols-7 border-b border-border bg-surface-2 text-xs font-semibold uppercase text-muted" role="row">
          {header.map((h) => <div key={h} role="columnheader" className="px-2 py-2">{h}</div>)}
        </div>
        <div className="grid min-w-[700px] grid-cols-7">
          {days.map((d) => {
            const inMonth = parseISODate(d).getMonth() === cursor.m;
            const tasks = app.data.tasks.filter((t) => t.dueDate === d);
            const showAll = expanded === d;
            const shown = showAll ? tasks : tasks.slice(0, MAX_VISIBLE);
            return (
              <div
                key={d}
                role="gridcell"
                onClick={() => openTaskForm({ dueDate: d })}
                className={cn("min-h-28 cursor-pointer border-b border-r border-border p-1.5 hover:bg-surface-2", !inMonth && "bg-bg text-muted")}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", d === app.today && "bg-primary font-semibold text-primary-fg")}>{Number(d.slice(8))}</span>
                  <span className="sr-only">{app.fmt(d)}</span>
                </div>
                <ul className="flex flex-col gap-1">
                  {shown.map((t) => {
                    const p = app.projects.get(t.projectId);
                    return (
                      <li key={t.id}>
                        <Link
                          href={`/tasks/${t.id}`}
                          onClick={(e) => e.stopPropagation()}
                          title={`${app.code(t)} ${t.title}`}
                          style={{ background: p?.color }}
                          className={cn("block truncate rounded-sm px-1.5 py-0.5 text-[11px] font-medium text-white", t.status === "done" && "line-through opacity-60")}
                        >
                          {app.code(t)} {t.title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {tasks.length > MAX_VISIBLE ? (
                  <button type="button" onClick={(e) => { e.stopPropagation(); setExpanded(showAll ? null : d); }} className="mt-1 text-[11px] font-medium text-primary hover:underline">
                    {showAll ? "Show less" : `+${tasks.length - MAX_VISIBLE} more`}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-[13px] text-muted">Click a day to create a task due on that date. Colors show the project.</p>
    </>
  );
}
