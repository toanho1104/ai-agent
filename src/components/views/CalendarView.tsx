"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { IconChevronLeft, IconChevronRight, IconPlus } from "@/components/icons";
import { Button, PageHeader } from "@/components/ui";
import { useUI } from "@/components/ui-state";
import { monthGrid, parseISODate, weekdayLabels } from "@/lib/dates";
import type { ISODate, Task } from "@/lib/types";
import { bucketByDay, splitVisible } from "@/lib/views";
import { useFmt, useLoaded, useTaskLookup } from "@/store/hooks";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MAX_PER_DAY = 3;

export function CalendarView() {
  const d = useLoaded();
  const fmt = useFmt();
  const ui = useUI();
  const router = useRouter();
  const lookup = useTaskLookup();
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(null);
  const [expanded, setExpanded] = useState<ISODate[]>([]);

  const base = parseISODate(fmt.today);
  const { y, m } = cursor ?? { y: base.getFullYear(), m: base.getMonth() };
  const days = useMemo(() => monthGrid(y, m, fmt.weekStartsOn), [y, m, fmt.weekStartsOn]);
  const buckets = useMemo(() => bucketByDay(d.tasks, days), [d.tasks, days]);
  const shift = (n: number) => {
    const t = y * 12 + m + n;
    setCursor({ y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 });
  };
  const toggle = (day: ISODate) => setExpanded((e) => (e.includes(day) ? e.filter((x) => x !== day) : [...e, day]));

  const chip = (t: Task) => {
    const p = lookup.project(t.projectId);
    return (
      <button
        key={t.id}
        type="button"
        onClick={(e) => { e.stopPropagation(); router.push(`/tasks/${t.id}`); }}
        title={`${lookup.code(t)} ${t.title}${p ? ` (${p.name})` : ""}`}
        aria-label={`${lookup.code(t)} ${t.title}${p ? `, project ${p.name}` : ""}`}
        className={`block w-full truncate rounded-sm border border-border border-l-4 bg-surface px-1.5 py-0.5 text-left text-xs hover:bg-surface-2 ${t.status === "done" ? "text-muted line-through" : "text-text"}`}
        style={{ borderLeftColor: p?.color }}
      >
        <span className="font-mono text-muted">{lookup.code(t)}</span> {t.title}
      </button>
    );
  };

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Tasks by due date"
        actions={
          <>
            <Button variant="secondary" size="sm" aria-label="Previous month" onClick={() => shift(-1)}><IconChevronLeft size={16} /></Button>
            <Button variant="secondary" size="sm" onClick={() => setCursor(null)}>Today</Button>
            <Button variant="secondary" size="sm" aria-label="Next month" onClick={() => shift(1)}><IconChevronRight size={16} /></Button>
          </>
        }
      />
      <h2 aria-live="polite" className="mb-3 text-lg font-semibold">{MONTHS[m]} {y}</h2>
      <div role="grid" aria-label={`${MONTHS[m]} ${y}`} className="overflow-hidden rounded-lg border border-border bg-surface">
        <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-2">
          {weekdayLabels(fmt.weekStartsOn).map((w) => (
            <div key={w} role="columnheader" className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{w}</div>
          ))}
        </div>
        {Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7)).map((week) => (
        <div key={week[0]} role="row" className="grid grid-cols-7">
          {week.map((day) => {
            const inMonth = parseISODate(day).getMonth() === m;
            const isToday = day === fmt.today;
            const list = buckets.get(day) ?? [];
            const open = expanded.includes(day);
            const { visible, hidden } = splitVisible(list, MAX_PER_DAY);
            const num = Number(day.slice(8));
            return (
              <div
                key={day}
                role="gridcell"
                aria-label={`${fmt.date(day)}${isToday ? ", today" : ""}`}
                aria-current={isToday ? "date" : undefined}
                data-today={isToday || undefined}
                onClick={() => ui.openTaskForm({ dueDate: day })}
                className={`group flex min-h-28 cursor-pointer flex-col gap-1 border-b border-r border-border p-1.5 ${inMonth ? "" : "bg-surface-2 text-muted"} ${isToday ? "ring-2 ring-inset ring-primary" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex size-6 items-center justify-center rounded-full text-xs ${isToday ? "bg-primary font-semibold text-primary-fg" : ""}`}>{num}</span>
                  <button
                    type="button"
                    aria-label={`New task on ${fmt.date(day)}`}
                    onClick={(e) => { e.stopPropagation(); ui.openTaskForm({ dueDate: day }); }}
                    className="rounded-sm p-0.5 text-muted opacity-0 hover:bg-surface-2 focus:opacity-100 group-hover:opacity-100"
                  >
                    <IconPlus size={14} />
                  </button>
                </div>
                {(open ? list : visible).map(chip)}
                {hidden.length > 0 ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={(e) => { e.stopPropagation(); toggle(day); }}
                    className="rounded-sm px-1.5 text-left text-xs font-medium text-primary hover:underline"
                  >
                    {open ? "Show less" : `+${hidden.length} more`}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
        ))}
      </div>
    </div>
  );
}
