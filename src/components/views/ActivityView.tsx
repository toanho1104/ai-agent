"use client";
import { useState } from "react";
import Link from "next/link";
import { Avatar, EmptyState, Field, PageHeader, Select } from "@/components/ui";
import { filterActivity } from "@/lib/activityFilter";
import { now } from "@/lib/clock";
import { formatDate, relativeTime } from "@/lib/dates";
import { useAppData } from "@/lib/store";
import type { ActivityType } from "@/lib/types";

const TYPES: ActivityType[] = [
  "task.created", "task.updated", "task.deleted", "task.status", "project.created", "project.updated", "project.archived",
  "comment.created", "comment.deleted", "member.added", "member.removed", "member.role", "label.changed",
];

const TYPE_LABELS: Record<ActivityType, string> = {
  "task.created": "Task created", "task.updated": "Task updated", "task.deleted": "Task deleted", "task.status": "Task status changed",
  "project.created": "Project created", "project.updated": "Project updated", "project.archived": "Project archived",
  "comment.created": "Comment added", "comment.deleted": "Comment deleted", "member.added": "Member added", "member.removed": "Member removed",
  "member.role": "Role changed", "label.changed": "Label changed",
};

export function ActivityView() {
  const data = useAppData()!;
  const [projectId, setProjectId] = useState("");
  const [type, setType] = useState("");
  const list = filterActivity(data.activity, projectId, (type || undefined) as ActivityType | undefined);
  const n = now();
  return (
    <>
      <PageHeader title="Activity" />
      <div className="mb-4 flex flex-wrap gap-3">
        <Field label="Project">{(p) => (
          <Select {...p} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">All projects</option>
            {data.projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
          </Select>
        )}</Field>
        <Field label="Type">{(p) => (
          <Select {...p} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            {TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </Select>
        )}</Field>
      </div>
      {list.length === 0 ? (
        <EmptyState title="No activity" description="Nothing matches these filters." />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {list.map((a) => {
            const actor = data.users.find((u) => u.id === a.actorId);
            const task = a.taskId ? data.tasks.find((t) => t.id === a.taskId) : undefined;
            return (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                {actor ? <Avatar name={actor.name} color={actor.color} size={24} /> : null}
                <span className="min-w-0 flex-1">
                  {task ? <Link href={`/tasks/${task.id}`} className="hover:text-primary hover:underline">{a.message}</Link> : a.message}
                </span>
                <time dateTime={a.at} title={`${formatDate(a.at, data.settings.dateFormat)} ${new Date(a.at).toLocaleTimeString()}`} className="shrink-0 text-xs text-muted">
                  {relativeTime(a.at, n)}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
