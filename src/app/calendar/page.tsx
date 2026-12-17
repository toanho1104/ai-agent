"use client";
import Link from "next/link";
import { useState } from "react";
import { useCode } from "@/components/app/bits";
import { useApp, useTaskForm } from "@/components/app/context";
import { Button, cn, PageHeader } from "@/components/ui";
import { monthGrid, parseISODate } from "@/lib/dates";

const MAX = 3;
const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Calendar() {
  const { data, today } = useApp();
  const openTask = useTaskForm();
  const code = useCode();
  const t0 = parseISODate(today);
  const [ym, setYm] = useState({ y: t0.getFullYear(), m: t0.getMonth() });
  const [expanded, setExpanded] = useState<string | null>(null);
  const ws = data.settings.weekStartsOn;
  const weeks = monthGrid(ym.y, ym.m, ws);
  const step = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const days = [...NAMES.slice(ws), ...NAMES.slice(0, ws)];
  const title = new Date(ym.y, ym.m, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
  const activeProjects = new Set(data.projects.filter((p) => p.status === "active").map((p) => p.id));
  return (
    <>
      <PageHeader title="Calendar" description={title} actions={<>
        <Button variant="secondary" aria-label="Previous month" onClick={() => step(-1)}>‹</Button>
        <Button variant="secondary" onClick={() => setYm({ y: t0.getFullYear(), m: t0.getMonth() })}>Today</Button>
        <Button variant="secondary" aria-label="Next month" onClick={() => step(1)}>›</Button>
      </>} />
      <div className="overflow-x-auto">
        <div role="grid" aria-label={title} className="min-w-[640px] overflow-hidden rounded-lg border border-border bg-surface">
          <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-2">
            {days.map((d) => <div key={d} role="columnheader" className="px-2 py-1.5 text-xs font-semibold uppercase text-muted">{d}</div>)}
          </div>
          {weeks.map((w) => (
            <div key={w[0]} role="row" className="grid grid-cols-7">
              {w.map((day) => {
                const tasks = data.tasks.filter((t) => t.dueDate === day);
                const inMonth = parseISODate(day).getMonth() === ym.m;
                const shown = expanded === day ? tasks : tasks.slice(0, MAX);
                return (
                  <div key={day} role="gridcell" aria-label={day} onClick={(e) => { if (e.target === e.currentTarget) openTask({ dueDate: day, projectId: data.projects.find((p) => activeProjects.has(p.id))?.id }); }} className={cn("min-h-28 border-b border-r border-border p-1.5", !inMonth && "bg-surface-2/60 text-muted")}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className={cn("flex size-6 items-center justify-center rounded-full text-xs", day === today && "bg-primary text-primary-fg font-semibold")}>{Number(day.slice(8))}</span>
                      <button type="button" aria-label={`New task on ${day}`} className="rounded px-1 text-xs text-muted hover:bg-surface-2" onClick={() => openTask({ dueDate: day, projectId: data.projects.find((p) => activeProjects.has(p.id))?.id })}>+</button>
                    </div>
                    <div className="flex flex-col gap-1">
                      {shown.map((t) => {
                        const proj = data.projects.find((p) => p.id === t.projectId);
                        return (
                          <Link key={t.id} href={`/tasks/${t.id}`} title={`${code(t)} ${t.title}`} className={cn("truncate rounded-sm border-l-4 bg-surface-2 px-1.5 py-0.5 text-xs text-text hover:opacity-80", t.status === "done" && "line-through opacity-60")} style={{ borderLeftColor: proj?.color }}>
                            {code(t)} {t.title}
                          </Link>
                        );
                      })}
                      {tasks.length > MAX ? <button type="button" className="text-left text-xs text-primary hover:underline" onClick={() => setExpanded(expanded === day ? null : day)}>{expanded === day ? "Show less" : `+${tasks.length - MAX} more`}</button> : null}
                    </div>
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
