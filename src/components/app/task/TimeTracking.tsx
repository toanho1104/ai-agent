"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, Field, Input, ProgressBar } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { formatMinutes, toISODate } from "@/lib/dates";
import { taskMinutes } from "@/lib/stats";
import type { Task } from "@/lib/types";
import { Icon, useFormatDate } from "../common";
import { now } from "@/lib/clock";

export function TimeTracking({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { data, me, actions, today } = useApp();
  const fmt = useFormatDate();
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const total = taskMinutes(task);
  const myTimer = (data.timers ?? []).find((t) => t.userId === me.id);
  const running = myTimer?.taskId === task.id;
  const est = task.estimateHours;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const m = Number(minutes);
    if (!Number.isFinite(m) || m <= 0 || m > 24 * 60) { setError("Enter minutes between 1 and 1440"); return; }
    setError(undefined);
    actions.addTimeEntry(task.id, Math.round(m), date || toISODate(now()), note);
    setMinutes(""); setNote("");
  };

  return (
    <Card>
      <CardHeader
        title="Time"
        description={`${formatMinutes(total)} logged${est ? ` of ${est}h estimated` : ""}`}
        actions={!readOnly ? (
          running ? <Button size="sm" variant="danger" onClick={() => actions.stopTimer()}><Icon name="stop" size={12} />Stop timer</Button>
            : <Button size="sm" onClick={() => actions.startTimer(task.id)}><Icon name="play" size={12} />{myTimer ? "Switch timer here" : "Start timer"}</Button>
        ) : undefined}
      />
      <div className="space-y-4 p-5">
        {est ? <ProgressBar value={Math.min(100, (total / (est * 60)) * 100)} label="Logged time against estimate" /> : null}
        {est && total > est * 60 ? <p className="text-[13px] text-danger">Over estimate by {formatMinutes(total - est * 60)}</p> : null}
        {task.timeEntries.length === 0 ? <p className="text-[13px] text-muted">No time logged yet.</p> : (
          <ul className="text-[13px]">
            {task.timeEntries.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 border-b border-border py-1.5 last:border-b-0">
                <span>{formatMinutes(e.minutes)} · {data.users.find((u) => u.id === e.userId)?.name ?? "Former member"} · {fmt(toISODate(new Date(e.startedAt)))}{e.note ? ` · ${e.note}` : ""}</span>
                {!readOnly ? <Button size="sm" variant="ghost" aria-label="Remove time entry" onClick={() => actions.removeTimeEntry(task.id, e.id)}>✕</Button> : null}
              </li>
            ))}
          </ul>
        )}
        {!readOnly ? (
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[100px_150px_1fr_auto] sm:items-start" noValidate>
            <Field label="Minutes" error={error}>{(p) => <Input {...p} type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
            <Field label="Date">{(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            <Field label="Note">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
            <Button type="submit" variant="secondary" className="sm:mt-6">Log time</Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}
