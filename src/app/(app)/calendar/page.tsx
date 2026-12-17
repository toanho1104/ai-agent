"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, PageHeader } from "@/components/ui";
import { MONTH_NAMES, addDays, daysInMonth, parseISO, startOfWeek, toISO, weekday } from "@/lib/dates";
import { useApp } from "@/components/app/AppProvider";
import { taskCodeOf } from "@/components/app/common";

const MAX_PER_DAY = 3;

export default function CalendarPage() {
  const { data, today, openTask } = useApp();
  const ws = data.settings.weekStartsOn;
  const [ym, setYm] = useState(() => ({ y: parseISO(today).y, m: parseISO(today).m }));
  const [expanded, setExpanded] = useState<string | null>(null);
  const first = toISO(ym.y, ym.m, 1);
  const gridStart = startOfWeek(first, ws);
  const lead = (weekday(first) - ws + 7) % 7;
  const weeks = Math.ceil((lead + daysInMonth(ym.y, ym.m)) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const names = Array.from({ length: 7 }, (_, i) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(ws + i) % 7]!);
  const shift = (n: number) => setYm(({ y, m }) => { const idx = y * 12 + (m - 1) + n; return { y: Math.floor(idx / 12), m: (idx % 12) + 1 }; });

  return (
    <>
      <PageHeader
        title="Calendar"
        description={`${MONTH_NAMES[ym.m - 1]} ${ym.y}`}
        actions={<><Button variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>←</Button><Button variant="secondary" onClick={() => setYm({ y: parseISO(today).y, m: parseISO(today).m })}>Today</Button><Button variant="secondary" aria-label="Next month" onClick={() => shift(1)}>→</Button></>}
      />
      <div role="grid" aria-label={`${MONTH_NAMES[ym.m - 1]} ${ym.y}`} className="overflow-x-auto rounded-lg border border-border bg-surface">
        <div className="min-w-[720px]">
          <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-2">
            {names.map((n) => <div key={n} role="columnheader" className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{n}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const inMonth = parseISO(d).m === ym.m;
              const tasks = data.tasks.filter((t) => t.dueDate === d);
              const shown = expanded === d ? tasks : tasks.slice(0, MAX_PER_DAY);
              return (
                <div
                  key={d}
                  role="gridcell"
                  data-date={d}
                  onClick={(e) => { if (e.target === e.currentTarget) openTask({ dueDate: d }); }}
                  className={`min-h-28 cursor-pointer border-b border-r border-border p-1.5 ${inMonth ? "" : "bg-surface-2/60 text-muted"}`}
                >
                  <button type="button" onClick={() => openTask({ dueDate: d })} aria-label={`New task on ${d}`} className={`mb-1 inline-flex size-6 items-center justify-center rounded-full text-xs ${d === today ? "bg-primary text-primary-fg font-semibold" : "hover:bg-surface-2"}`}>{parseISO(d).d}</button>
                  <ul className="flex flex-col gap-1">
                    {shown.map((t) => {
                      const p = data.projects.find((x) => x.id === t.projectId);
                      return (
                        <li key={t.id}>
                          <Link href={`/tasks/${t.id}`} onClick={(e) => e.stopPropagation()} title={t.title} className={`block truncate rounded-sm border-l-4 bg-surface-2 px-1.5 py-0.5 text-xs text-text hover:bg-border ${t.status === "done" ? "line-through opacity-70" : ""}`} style={{ borderLeftColor: p?.color }}>
                            <span className="text-muted">{taskCodeOf(data, t)}</span> {t.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  {tasks.length > MAX_PER_DAY ? (
                    <button type="button" className="mt-1 text-xs text-primary hover:underline" onClick={() => setExpanded(expanded === d ? null : d)}>
                      {expanded === d ? "Show less" : `+${tasks.length - MAX_PER_DAY} more`}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
