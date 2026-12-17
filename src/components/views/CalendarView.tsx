"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, PageHeader } from "@/components/ui";
import { useTaskModal } from "@/components/shell/AppProviders";
import { groupByDay, monthTitle, shiftMonth, weekdayHeader } from "@/lib/calendar";
import { formatDate, monthGrid, todayISO } from "@/lib/dates";
import { useAppData } from "@/lib/store";
import { taskCode } from "@/lib/selectors";

const MAX = 3;

export function CalendarView() {
  const data = useAppData()!;
  const modal = useTaskModal();
  const today = todayISO();
  const [cur, setCur] = useState(() => ({ year: Number(today.slice(0, 4)), month0: Number(today.slice(5, 7)) - 1 }));
  const [expanded, setExpanded] = useState<string | null>(null);
  const ws = data.settings.weekStartsOn;
  const byDay = groupByDay(data.tasks);
  const projectColor = (id: string) => data.projects.find((p) => p.id === id)?.color;
  const go = (delta: number) => setCur((c) => shiftMonth(c.year, c.month0, delta));

  return (
    <>
      <PageHeader
        title="Calendar"
        actions={<>
          <Button variant="secondary" aria-label="Previous month" onClick={() => go(-1)}>Prev</Button>
          <Button variant="secondary" onClick={() => setCur({ year: Number(today.slice(0, 4)), month0: Number(today.slice(5, 7)) - 1 })}>Today</Button>
          <Button variant="secondary" aria-label="Next month" onClick={() => go(1)}>Next</Button>
        </>}
      />
      <h2 aria-live="polite" className="mb-3 text-lg font-semibold">{monthTitle(cur.year, cur.month0)}</h2>
      <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-border bg-surface text-sm">
        {weekdayHeader(ws).map((d) => <div key={d} className="border-b border-border px-2 py-1.5 text-xs font-medium text-muted">{d}</div>)}
        {monthGrid(cur.year, cur.month0, ws).map((iso) => {
          const inMonth = Number(iso.slice(5, 7)) - 1 === cur.month0;
          const tasks = byDay[iso] ?? [];
          const open = expanded === iso;
          const list = open ? tasks : tasks.slice(0, MAX);
          return (
            <div key={iso} className={`relative min-h-24 border-b border-r border-border p-1 ${inMonth ? "" : "bg-surface-2 text-muted"} ${iso === today ? "ring-2 ring-inset ring-primary" : ""}`}>
              <button type="button" aria-label={`New task on ${formatDate(iso, data.settings.dateFormat)}`} className="absolute inset-0 hover:bg-surface-2" onClick={() => modal.open({ dueDate: iso })} />
              <div className="pointer-events-none relative">
                <div className={`mb-1 px-1 text-xs ${iso === today ? "font-semibold text-primary" : ""}`}>{Number(iso.slice(8))}</div>
                <ul className="flex flex-col gap-0.5">
                  {list.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/tasks/${t.id}`}
                        title={`${taskCode(data, t)} ${t.title}`}
                        style={{ borderLeftColor: projectColor(t.projectId) }}
                        className="pointer-events-auto block truncate rounded border-l-4 bg-surface px-1.5 py-0.5 text-xs text-text hover:bg-surface-2"
                      >
                        <span className="font-mono text-muted">{taskCode(data, t)}</span> {t.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                {tasks.length > MAX ? (
                  <button type="button" aria-expanded={open} onClick={() => setExpanded(open ? null : iso)} className="pointer-events-auto mt-0.5 px-1 text-xs text-primary hover:underline">
                    {open ? "Show less" : `+${tasks.length - MAX} more`}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
