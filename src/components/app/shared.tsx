"use client";
import Link from "next/link";
import { Avatar, Badge, ColorDot, type Tone } from "@/components/ui";
import { parseMarkdown } from "@/lib/markdown";
import { PRIORITY_LABEL, STATUS_LABEL, taskCode } from "@/lib/selectors";
import { useDB, useFormatDate } from "@/lib/store";
import type { Label, Priority, Task, TaskStatus, User } from "@/lib/types";

export const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", in_progress: "info", review: "warning", done: "success" };
export const PRIORITY_TONE: Record<Priority, Tone> = { low: "neutral", medium: "info", high: "warning", urgent: "danger" };

export const StatusBadge = ({ status }: { status: TaskStatus }) => <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
export const PriorityBadge = ({ priority }: { priority: Priority }) => <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>;

export function LabelChip({ label }: { label: Pick<Label, "name" | "color"> }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs text-text">
      <ColorDot color={label.color} />{label.name}
    </span>
  );
}
export function UserAvatar({ user, size = 24 }: { user: Pick<User, "name" | "color"> | undefined | null; size?: number }) {
  return user ? <Avatar name={user.name} color={user.color} size={size} /> : null;
}
export function TaskLabels({ task }: { task: Task }) {
  const d = useDB();
  const labels = task.labelIds.map((id) => d.labels.find((l) => l.id === id)).filter((l): l is Label => !!l);
  return <>{labels.map((l) => <LabelChip key={l.id} label={l} />)}</>;
}
export function useTaskCode() {
  const d = useDB();
  return (t: Pick<Task, "projectId" | "number">) => taskCode(t, d.projects);
}
export function DueDate({ date, overdue }: { date: string | null; overdue: boolean }) {
  const fmt = useFormatDate();
  if (!date) return <span className="text-muted">No date</span>;
  return overdue ? (
    <span className="text-danger">{fmt(date)} <span className="font-medium">(overdue)</span></span>
  ) : (
    <span>{fmt(date)}</span>
  );
}
export function TaskLink({ task, className }: { task: Task; className?: string }) {
  return <Link href={`/tasks/${task.id}`} className={className ?? "hover:underline"}>{task.title}</Link>;
}

/** Renders the safe markdown subset. Never injects HTML. */
export function Markdown({ text }: { text: string }) {
  const d = useDB();
  const tokens = parseMarkdown(text, d.users);
  return (
    <span className="break-words">
      {tokens.map((t, i) => {
        switch (t.type) {
          case "bold": return <strong key={i}>{t.text}</strong>;
          case "italic": return <em key={i}>{t.text}</em>;
          case "code": return <code key={i} className="rounded-sm bg-surface-2 px-1 py-0.5 font-mono text-[13px]">{t.text}</code>;
          case "link": return <a key={i} href={t.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{t.text}</a>;
          case "mention": return <span key={i} className="rounded-sm bg-primary/15 px-1 font-medium text-primary">{t.text}</span>;
          case "br": return <br key={i} />;
          default: return <span key={i}>{t.text}</span>;
        }
      })}
    </span>
  );
}
