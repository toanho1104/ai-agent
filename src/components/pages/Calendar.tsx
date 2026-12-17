"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useData, useToday } from "@/components/app/AppProvider";
import { useTaskModal } from "@/components/app/TaskModal";
import { Button, cn, PageHeader } from "@/components/ui";
import { addDays, MONTH_NAMES, startOfWeek } from "@/lib/dates";

const MAX_CHIPS = 3;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function Calendar() {
  const data = useData();
  const today = useToday();
  const { openNew } = useTaskModal();
  const ws = data.settings.weekStartsOn;
  const [cursor, setCursor] = useState(() => today.slice(0, 7));
  const [expanded, setExpanded] = useState<string | null>(null);
  const [y, m] = cursor.split("-").map(Number) as [number, number];
  const first = `${cursor}-01`;
  const gridStart = startOfWeek(first, ws);
  const offset = (new Date(y, m - 1, 1).getDay() - ws + 7) % 7;
  const weeks = Math.ceil((offset + new Date(y, m, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const shift = (n: number) => { const t = y * 12 + (m - 1) + n; setCursor(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`); setExpanded(null); };
  const allTasks = data.tasks;
  const byDay = useMemo(() => {
    const m = new Map<string, typeof allTasks>();
    for (const t of allTasks) if (t.dueDate) m.set(t.dueDate, [...(m.get(t.dueDate) ?? []), t]);
    return m;
  }, [allTasks]);
  const headers = Array.from({ length: 7 }, (_, i) => DAY_NAMES[(ws + i) % 7]!);
  const colorOf = (id: string) => data.projects.find((p) => p.id === id)?.color ?? "#64748b";
  const keyOf = (id: string) => data.projects.find((p) => p.id === id)?.key ?? "";

  return (
    <>
      <PageHeader title="Calendar" actions={<><Button variant="secondary" size="sm" aria-label="Previous month" onClick={() => shift(-1)}>←</Button><Button variant="secondary" size="sm" onClick={() => { setCursor(today.slice(0, 7)); setExpanded(null); }}>Today</Button><Button variant="secondary" size="sm" aria-label="Next month" onClick={() => shift(1)}>→</Button></>} />
      <h2 aria-live="polite" className="mb-3 text-[15px] font-semibold">{MONTH_NAMES[m - 1]} {y}</h2>
      <div role="grid" aria-label={`${MONTH_NAMES[m - 1]} ${y}`} className="overflow-hidden rounded-lg border border-border bg-surface">
        <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-2">
          {headers.map((h) => <div key={h} role="columnheader" className="px-2 py-1.5 text-xs font-semibold uppercase text-muted">{h}</div>)}
        </div>
        {Array.from({ length: weeks }, (_, w) => (
          <div key={w} role="row" className="grid grid-cols-7">
            {days.slice(w * 7, w * 7 + 7).map((day) => {
              const inMonth = day.startsWith(cursor);
              const tasks = byDay.get(day) ?? [];
              const show = expanded === day ? tasks : tasks.slice(0, MAX_CHIPS);
              return (
                <div key={day} role="gridcell" onClick={(e) => { if (e.target === e.currentTarget) openNew({ dueDate: day }); }} className={cn("min-h-28 border-b border-r border-border p-1.5", !inMonth && "bg-surface-2/60 text-muted")}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", day === today && "bg-primary font-semibold text-primary-fg")}>{Number(day.slice(8))}</span>
                    <button type="button" aria-label={`New task on ${day}`} onClick={() => openNew({ dueDate: day })} className="rounded-sm px-1 text-muted hover:bg-surface-2 hover:text-text">+</button>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {show.map((t) => (
                      <li key={t.id}>
                        <Link href={`/tasks/${t.id}`} title={`${keyOf(t.projectId)}-${t.number} ${t.title}`} style={{ borderLeftColor: colorOf(t.projectId) }} className={cn("block truncate rounded-sm border-l-4 bg-surface-2 px-1.5 py-0.5 text-xs text-text hover:bg-border", t.status === "done" && "line-through opacity-70")}>{t.title}</Link>
                      </li>
                    ))}
                  </ul>
                  {tasks.length > MAX_CHIPS ? <button type="button" onClick={() => setExpanded(expanded === day ? null : day)} className="mt-1 text-xs text-primary hover:underline">{expanded === day ? "Show less" : `+${tasks.length - MAX_CHIPS} more`}</button> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
