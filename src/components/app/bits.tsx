"use client";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { Avatar, Badge, ColorDot } from "@/components/ui";
import { isOverdue } from "@/lib/filters";
import { PRIORITY_LABEL, PRIORITY_TONE, STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import { parseMarkdown, type Inline } from "@/lib/markdown";
import type { Label, Priority, Task, TaskStatus, User } from "@/lib/types";
import { useApp } from "./context";

export const StatusBadge = ({ status }: { status: TaskStatus }) => <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
export const PriorityBadge = ({ priority }: { priority: Priority }) => <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>;

export const LabelChip = ({ label }: { label: Label }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs"><ColorDot color={label.color} />{label.name}</span>
);

export const UserAvatar = ({ user, size = 24 }: { user?: User | null; size?: number }) =>
  user ? <Avatar name={user.name} color={user.color} size={size} /> : <span className="text-muted" aria-label="Unassigned">—</span>;

/** Due date; overdue ones are danger-colored and carry a text marker (color is never the only signal). */
export function DueDate({ task }: { task: Pick<Task, "dueDate" | "status"> }) {
  const { fmt, today } = useApp();
  if (!task.dueDate) return <span className="text-muted">No date</span>;
  const over = isOverdue(task as Task, today);
  return <span className={over ? "text-danger" : "text-muted"}>{over ? "⚠ Overdue " : ""}{fmt(task.dueDate)}</span>;
}

export function useCode() {
  const { data } = useApp();
  return (t: Task) => `${data.projects.find((p) => p.id === t.projectId)?.key ?? "?"}-${t.number}`;
}

export const TaskLink = ({ task, children }: { task: Task; children?: ReactNode }) => (
  <Link href={`/tasks/${task.id}`} className="hover:underline">{children}</Link>
);

function renderInline(tokens: Inline[]): ReactNode {
  return tokens.map((t, i) => {
    switch (t.t) {
      case "text": return <Fragment key={i}>{t.v}</Fragment>;
      case "bold": return <strong key={i}>{renderInline(t.c)}</strong>;
      case "italic": return <em key={i}>{renderInline(t.c)}</em>;
      case "code": return <code key={i} className="rounded-sm bg-surface-2 px-1 font-mono text-[13px]">{t.v}</code>;
      case "link": return <a key={i} href={t.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{t.v}</a>;
      case "mention": return <span key={i} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">{t.v}</span>;
      case "br": return <br key={i} />;
    }
  });
}
export function Markdown({ source }: { source: string }) {
  const { data } = useApp();
  return <div className="break-words text-sm">{renderInline(parseMarkdown(source, data.users))}</div>;
}
