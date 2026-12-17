"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, Badge, cn, type Tone } from "@/components/ui";
import { parseMarkdown, type MdNode } from "@/lib/markdown";
import type { AppData, Label, Priority, Task, TaskStatus, User } from "@/lib/types";
import { isOverdue } from "@/lib/stats";

export const STATUSES: Array<{ id: TaskStatus; label: string; tone: Tone }> = [
  { id: "todo", label: "To do", tone: "neutral" },
  { id: "in_progress", label: "In progress", tone: "info" },
  { id: "review", label: "Review", tone: "warning" },
  { id: "done", label: "Done", tone: "success" },
];
export const PRIORITIES: Array<{ id: Priority; label: string; tone: Tone }> = [
  { id: "low", label: "Low", tone: "neutral" },
  { id: "medium", label: "Medium", tone: "info" },
  { id: "high", label: "High", tone: "warning" },
  { id: "urgent", label: "Urgent", tone: "danger" },
];
export const RECURRENCES = [
  { id: "none", label: "Does not repeat" },
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
] as const;

export function StatusBadge({ status }: { status: TaskStatus }) {
  const s = STATUSES.find((x) => x.id === status)!;
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITIES.find((x) => x.id === priority)!;
  return <Badge tone={p.tone}>{p.label}</Badge>;
}

export function LabelChip({ label }: { label: Label }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2 py-0.5 text-xs">
      <span aria-hidden className="inline-block size-2 rounded-full" style={{ background: label.color }} />
      {label.name}
    </span>
  );
}

export function UserAvatar({ user, size }: { user: User | undefined | null; size?: number }) {
  if (!user) return <span className="text-muted" aria-label="Unassigned">—</span>;
  return <Avatar name={user.name} color={user.color} size={size} />;
}

export function DueDate({ task, today, fmt }: { task: Pick<Task, "dueDate" | "status">; today: string; fmt: (d: string | null) => string }) {
  if (!task.dueDate) return <span className="text-muted">No date</span>;
  const late = isOverdue(task as Task, today);
  return (
    <span className={cn(late ? "text-danger font-medium" : "text-muted")}>
      {late ? "⚠ " : ""}
      {fmt(task.dueDate)}
      {late ? <span className="sr-only"> (overdue)</span> : null}
    </span>
  );
}

export function taskCodeOf(data: Pick<AppData, "projects">, t: Task): string {
  return `${data.projects.find((p) => p.id === t.projectId)?.key ?? "???"}-${t.number}`;
}

export function TaskLink({ data, task, children }: { data: AppData; task: Task; children?: ReactNode }) {
  return (
    <Link href={`/tasks/${task.id}`} className="hover:underline">
      {children ?? task.title}
      <span className="sr-only"> ({taskCodeOf(data, task)})</span>
    </Link>
  );
}

function renderNodes(nodes: MdNode[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text": return n.text;
      case "br": return <br key={i} />;
      case "bold": return <strong key={i}>{renderNodes(n.children)}</strong>;
      case "italic": return <em key={i}>{renderNodes(n.children)}</em>;
      case "code": return <code key={i} className="rounded-sm bg-surface-2 px-1 font-mono text-[13px]">{n.text}</code>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{renderNodes(n.children)}</a>;
      case "mention": return <span key={i} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">{n.text}</span>;
    }
  });
}

/** Safe markdown: renders a node tree as React elements, never raw HTML. */
export function Markdown({ text, users }: { text: string; users: User[] }) {
  return <div className="break-words text-sm">{renderNodes(parseMarkdown(text, users))}</div>;
}

export function SubtaskProgress({ task }: { task: Task }) {
  if (!task.subtasks.length) return null;
  const done = task.subtasks.filter((s) => s.done).length;
  return <span className="text-xs text-muted" aria-label={`${done} of ${task.subtasks.length} subtasks done`}>☑ {done}/{task.subtasks.length}</span>;
}
