"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Badge, Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Textarea, useToast } from "@/components/ui";
import { Icon } from "@/components/app/icons";
import { Markdown, PriorityBadge, StatusBadge, UserAvatar } from "@/components/app/shared";
import { useTick } from "@/components/app/TimerIndicator";
import { useUi } from "@/components/app/UiProvider";
import * as A from "@/lib/actions";
import { now, todayISO } from "@/lib/clock";
import { formatElapsed, formatHours, formatMinutes, localDateOf, relativeTime } from "@/lib/dates";
import { PRIORITIES, PRIORITY_LABEL, RECURRENCE_LABEL, STATUSES, STATUS_LABEL, isOverdue, loggedMinutes, subtaskProgress, taskCode } from "@/lib/selectors";
import { act, commit, useDB, useFormatDate, useMe } from "@/lib/store";
import { LABEL_COLORS, type Priority, type Recurrence, type Task, type TaskStatus } from "@/lib/types";
import { validateTaskInput, validateTimeInput, type Errors } from "@/lib/validation";

/** Local draft that re-syncs whenever the stored value changes. */
function useDraft(value: string): [string, (v: string) => void] {
  const [draft, setDraft] = useState(value);
  const [prev, setPrev] = useState(value);
  if (value !== prev) { setPrev(value); setDraft(value); }
  return [draft, setDraft];
}

function SubtaskRow({ task, index, readOnly }: { task: Task; index: number; readOnly: boolean }) {
  const toast = useToast();
  const s = task.subtasks[index]!;
  const [title, setTitle] = useDraft(s.title);
  const commitTitle = () => {
    if (!title.trim()) { setTitle(s.title); return; }
    if (title.trim() !== s.title) act((x) => A.renameSubtask(x, task.id, s.id, title));
  };
  return (
    <li className="flex items-center gap-2 py-1.5">
      <input type="checkbox" aria-label={`Mark "${s.title}" ${s.done ? "not done" : "done"}`} className="size-4 accent-[var(--primary)]" checked={s.done} disabled={readOnly} onChange={() => act((x) => A.toggleSubtask(x, task.id, s.id))} />
      <input
        aria-label="Subtask title"
        value={title}
        disabled={readOnly}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commitTitle}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        className={`min-w-0 flex-1 rounded-sm bg-transparent px-1.5 py-1 text-sm hover:bg-surface-2 focus:bg-surface-2 focus:outline-none focus:ring-2 focus:ring-ring ${s.done ? "text-muted line-through" : ""}`}
      />
      <button type="button" aria-label={`Move "${s.title}" up`} disabled={readOnly || index === 0} onClick={() => act((x) => A.moveSubtask(x, task.id, s.id, -1))} className="rounded-sm p-1 text-muted hover:bg-surface-2 disabled:opacity-40"><Icon name="up" size={14} /></button>
      <button type="button" aria-label={`Move "${s.title}" down`} disabled={readOnly || index === task.subtasks.length - 1} onClick={() => act((x) => A.moveSubtask(x, task.id, s.id, 1))} className="rounded-sm p-1 text-muted hover:bg-surface-2 disabled:opacity-40"><Icon name="down" size={14} /></button>
      <button
        type="button"
        aria-label={`Delete subtask "${s.title}"`}
        disabled={readOnly}
        onClick={() => {
          const removed = s;
          act((x) => A.deleteSubtask(x, task.id, s.id));
          toast({ message: "Subtask deleted", action: { label: "Undo", onClick: () => commit((x) => A.insertSubtask(x, task.id, removed, index)) } });
        }}
        className="rounded-sm p-1 text-muted hover:bg-surface-2 hover:text-danger disabled:opacity-40"
      ><Icon name="trash" size={14} /></button>
    </li>
  );
}

function Subtasks({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const [title, setTitle] = useState("");
  const sp = subtaskProgress(task);
  return (
    <Card>
      <CardHeader title="Subtasks" description={sp.total ? `${sp.done}/${sp.total} done` : "Break the work into steps"} />
      <div className="p-5">
        {sp.total ? <div className="mb-3"><ProgressBar value={(sp.done / sp.total) * 100} label="Subtask progress" /></div> : null}
        {task.subtasks.length === 0 ? <p className="text-[13px] text-muted">No subtasks yet.</p> : (
          <ul className="divide-y divide-border">{task.subtasks.map((s, i) => <SubtaskRow key={s.id} task={task} index={i} readOnly={readOnly} />)}</ul>
        )}
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { act((x) => A.addSubtask(x, task.id, title)); setTitle(""); } }}>
          <Input aria-label="New subtask" placeholder="Add a subtask…" value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={readOnly || !title.trim()}>Add</Button>
        </form>
      </div>
    </Card>
  );
}

function Comments({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const d = useDB();
  const me = useMe();
  const toast = useToast();
  const [body, setBody] = useState("");
  const list = d.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <Card>
      <CardHeader title="Comments" description={`${list.length} comment${list.length === 1 ? "" : "s"}`} />
      <div className="p-5">
        {list.length === 0 ? <p className="mb-4 text-[13px] text-muted">No comments yet.</p> : (
          <ul className="mb-4 flex flex-col gap-4">
            {list.map((c) => {
              const author = d.users.find((u) => u.id === c.authorId);
              return (
                <li key={c.id} className="flex gap-3">
                  <UserAvatar user={author ?? { name: "Unknown", color: LABEL_COLORS[7] }} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px]"><span className="font-medium">{author?.name ?? "Unknown user"}</span> <span className="text-muted">{relativeTime(c.createdAt, now())}</span></p>
                    <p className="mt-0.5 text-sm"><Markdown text={c.body} /></p>
                  </div>
                  {c.authorId === me.id ? (
                    <button
                      type="button"
                      aria-label="Delete comment"
                      onClick={() => {
                        act((x) => A.deleteComment(x, c.id));
                        toast({ message: "Comment deleted", action: { label: "Undo", onClick: () => commit((x) => A.restoreComment(x, c)) } });
                      }}
                      className="self-start rounded-sm p-1 text-muted hover:bg-surface-2 hover:text-danger"
                    ><Icon name="trash" size={14} /></button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) { act((x, actor) => A.addComment(x, task.id, actor, body)); setBody(""); } }} className="flex flex-col gap-2">
          <Field label="Add a comment" hint="Supports **bold**, *italic*, `code`, links and @Name mentions">
            {(p) => <Textarea {...p} value={body} disabled={readOnly} onChange={(e) => setBody(e.target.value)} />}
          </Field>
          <div><Button type="submit" disabled={readOnly || !body.trim()}>Comment</Button></div>
        </form>
      </div>
    </Card>
  );
}

function TimeTracking({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const d = useDB();
  const me = useMe();
  const fmt = useFormatDate();
  const timer = d.timers?.[me.id];
  const running = timer?.taskId === task.id;
  const tick = useTick(1000, running);
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(() => todayISO());
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const total = loggedMinutes(task);
  const est = task.estimateHours;
  const entries = [...task.timeEntries].sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(minutes);
    const errs = validateTimeInput(m, date);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    act((x, actor) => A.addTimeEntry(x, task.id, actor, { minutes: m, date, note }));
    setMinutes(""); setNote("");
  };

  return (
    <Card>
      <CardHeader
        title="Time"
        description={est ? `${formatMinutes(total)} logged of ${formatHours(est)} estimated` : `${formatMinutes(total)} logged · no estimate`}
        actions={
          running ? (
            <Button variant="danger" size="sm" disabled={readOnly} onClick={() => commit((x) => A.stopTimer(x, me.id))}><Icon name="stop" size={14} />Stop {formatElapsed(tick - new Date(timer!.startedAt).getTime())}</Button>
          ) : (
            <Button size="sm" disabled={readOnly} onClick={() => commit((x) => A.startTimer(x, me.id, task.id))}><Icon name="play" size={14} />Start timer</Button>
          )
        }
      />
      <div className="p-5">
        {est ? <div className="mb-3"><ProgressBar value={(total / 60 / est) * 100} label="Logged time versus estimate" /></div> : null}
        {timer && !running ? <p className="mb-3 text-[13px] text-muted">A timer is running on another task. Starting one here stops it.</p> : null}
        {entries.length === 0 ? <p className="mb-3 text-[13px] text-muted">No time logged yet.</p> : (
          <ul className="mb-4 divide-y divide-border">
            {entries.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-24 shrink-0 text-muted">{fmt(localDateOf(e.startedAt))}</span>
                <span className="w-16 shrink-0 font-medium">{formatMinutes(e.minutes)}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{d.users.find((u) => u.id === e.userId)?.name ?? "Unknown"}{e.note ? ` · ${e.note}` : ""}</span>
                <button type="button" aria-label="Delete time entry" disabled={readOnly} onClick={() => act((x) => A.deleteTimeEntry(x, task.id, e.id))} className="rounded-sm p-1 text-muted hover:bg-surface-2 hover:text-danger disabled:opacity-40"><Icon name="trash" size={14} /></button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-[100px_150px_1fr_auto] sm:items-start">
          <Field label="Minutes" error={errors.minutes}>{(p) => <Input {...p} type="number" min={1} value={minutes} disabled={readOnly} onChange={(e) => setMinutes(e.target.value)} />}</Field>
          <Field label="Date" error={errors.date}>{(p) => <Input {...p} type="date" value={date} disabled={readOnly} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label="Note">{(p) => <Input {...p} value={note} disabled={readOnly} onChange={(e) => setNote(e.target.value)} />}</Field>
          <Button type="submit" variant="secondary" className="sm:mt-[22px]" disabled={readOnly}>Log time</Button>
        </form>
      </div>
    </Card>
  );
}

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const d = useDB();
  const router = useRouter();
  const ui = useUi();
  const toast = useToast();
  const task = d.tasks.find((t) => t.id === id);
  const [editDesc, setEditDesc] = useState(false);
  const [descDraft, setDescDraft] = useState("");
  const [title, setTitle] = useDraft(task?.title ?? "");
  const [estimate, setEstimate] = useDraft(task?.estimateHours?.toString() ?? "");
  const [fieldErrors, setFieldErrors] = useState<Errors>({});

  if (!task) {
    return <EmptyState title="Task not found" description="This task does not exist or was deleted." action={<Link href="/tasks" className="text-primary hover:underline">Back to tasks</Link>} />;
  }
  const project = d.projects.find((p) => p.id === task.projectId);
  const readOnly = project?.status === "archived";
  const members = d.users.filter((u) => project?.memberIds.includes(u.id));
  const patch = (p: Partial<Task>) => act((x, actor) => A.updateTask(x, task.id, p, actor));
  const activity = d.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at));
  const today = todayISO();

  const saveTitle = () => {
    const errs = validateTaskInput({ title, projectId: task.projectId, estimateHours: null });
    setFieldErrors((e) => ({ ...e, title: errs.title ?? "" }));
    if (errs.title) return;
    if (title.trim() !== task.title) patch({ title: title.trim() });
  };
  const saveEstimate = () => {
    const h = estimate.trim() === "" ? null : Number(estimate);
    const errs = validateTaskInput({ title: "x", projectId: "x", estimateHours: h });
    setFieldErrors((e) => ({ ...e, estimateHours: errs.estimateHours ?? "" }));
    if (!errs.estimateHours && h !== task.estimateHours) patch({ estimateHours: h });
  };
  const remove = () => {
    const comments = d.comments.filter((c) => c.taskId === task.id);
    const removed = task;
    act((x, actor) => A.deleteTask(x, task.id, actor));
    toast({ message: `Deleted ${taskCode(task, d.projects)}`, action: { label: "Undo", onClick: () => commit((x) => A.restoreTask(x, removed, comments)) } });
    router.push("/tasks");
  };

  return (
    <>
      <div className="mb-2 text-[13px] text-muted">
        <Link href="/projects" className="hover:underline">Projects</Link> / <Link href={`/projects/${task.projectId}`} className="hover:underline">{project?.name}</Link> / <span>{taskCode(task, d.projects)}</span>
      </div>
      <PageHeader
        title={`${taskCode(task, d.projects)} ${task.title}`}
        actions={
          <>
            <Button variant="secondary" disabled={readOnly} onClick={() => ui.editTask(task)}>Edit</Button>
            <Button variant="danger" disabled={readOnly} onClick={remove}>Delete</Button>
          </>
        }
      />
      {readOnly ? <div className="mb-4"><Badge tone="warning">This project is archived, so the task is read-only.</Badge></div> : null}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <div className="flex flex-col gap-4 p-5">
              <Field label="Title" error={fieldErrors.title || undefined}>
                {(p) => <Input {...p} value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />}
              </Field>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <h2 className="text-[13px] font-medium">Description</h2>
                  {!editDesc ? <Button size="sm" variant="ghost" disabled={readOnly} onClick={() => { setDescDraft(task.description); setEditDesc(true); }}>Edit</Button> : null}
                </div>
                {editDesc ? (
                  <div className="flex flex-col gap-2">
                    <Textarea aria-label="Description" value={descDraft} onChange={(e) => setDescDraft(e.target.value)} />
                    <div className="flex gap-2"><Button size="sm" onClick={() => { patch({ description: descDraft }); setEditDesc(false); }}>Save</Button><Button size="sm" variant="secondary" onClick={() => setEditDesc(false)}>Cancel</Button></div>
                  </div>
                ) : task.description ? <p className="text-sm"><Markdown text={task.description} /></p> : <p className="text-[13px] text-muted">No description.</p>}
              </div>
            </div>
          </Card>
          <Subtasks task={task} readOnly={!!readOnly} />
          <TimeTracking task={task} readOnly={!!readOnly} />
          <Comments task={task} readOnly={!!readOnly} />
        </div>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Details" />
            <fieldset disabled={readOnly} className="flex flex-col gap-4 p-5">
              <legend className="sr-only">Task details</legend>
              <div className="flex gap-2"><StatusBadge status={task.status} /><PriorityBadge priority={task.priority} />{isOverdue(task, today) ? <Badge tone="danger">Overdue</Badge> : null}</div>
              <Field label="Status">{(p) => <Select {...p} value={task.status} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
              <Field label="Priority">{(p) => <Select {...p} value={task.priority} onChange={(e) => patch({ priority: e.target.value as Priority })}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
              <Field label="Assignee">
                {(p) => (
                  <Select {...p} value={task.assigneeId ?? ""} onChange={(e) => patch({ assigneeId: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Due date">{(p) => <Input {...p} type="date" value={task.dueDate ?? ""} onChange={(e) => patch({ dueDate: e.target.value || null })} />}</Field>
              <Field label="Estimate (hours)" error={fieldErrors.estimateHours || undefined}>
                {(p) => <Input {...p} type="number" step={0.5} min={0.5} max={100} value={estimate} onChange={(e) => setEstimate(e.target.value)} onBlur={saveEstimate} />}
              </Field>
              <Field label="Repeats">{(p) => <Select {...p} value={task.recurrence} onChange={(e) => patch({ recurrence: e.target.value as Recurrence })}>{(Object.keys(RECURRENCE_LABEL) as Recurrence[]).map((r) => <option key={r} value={r}>{RECURRENCE_LABEL[r]}</option>)}</Select>}</Field>
              <fieldset>
                <legend className="mb-1 text-[13px] font-medium">Labels</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {d.labels.map((l) => <Checkbox key={l.id} label={l.name} checked={task.labelIds.includes(l.id)} onChange={(e) => patch({ labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />)}
                </div>
              </fieldset>
            </fieldset>
          </Card>
          <Card>
            <CardHeader title="Activity" />
            {activity.length === 0 ? <p className="p-5 text-[13px] text-muted">No activity recorded.</p> : (
              <ul className="divide-y divide-border">
                {activity.map((a) => <li key={a.id} className="px-5 py-3 text-[13px]">{a.message}<span className="block text-xs text-muted">{relativeTime(a.at, now())}</span></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
