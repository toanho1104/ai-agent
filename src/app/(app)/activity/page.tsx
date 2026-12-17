"use client";
import Link from "next/link";
import { useState } from "react";
import { Card, EmptyState, Field, PageHeader, Select } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { UserAvatar } from "@/components/app/common";
import { relativeTime } from "@/lib/dates";
import type { ActivityType } from "@/lib/types";

const TYPES: Array<{ id: ActivityType | ""; label: string }> = [
  { id: "", label: "All types" },
  { id: "task.created", label: "Task created" }, { id: "task.updated", label: "Task updated" }, { id: "task.status", label: "Status change" }, { id: "task.deleted", label: "Task deleted" },
  { id: "comment.created", label: "Comment" }, { id: "project.created", label: "Project created" }, { id: "project.updated", label: "Project updated" }, { id: "project.archived", label: "Project archived" },
  { id: "member.added", label: "Member added" }, { id: "member.removed", label: "Member removed" }, { id: "label.changed", label: "Label changed" },
];

export default function ActivityPage() {
  const { data } = useApp();
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const items = data.activity.filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHeader title="Activity" description="Everything that happened, newest first." />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <Field label="Project">{(p) => <Select {...p} value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}</Select>}</Field>
        <Field label="Type">{(p) => <Select {...p} value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>}</Field>
      </div>
      {items.length === 0 ? <EmptyState title="No activity" description="Nothing matches these filters." /> : (
        <Card>
          <ul>
            {items.map((a) => (
              <li key={a.id} className="flex items-start gap-3 border-b border-border px-5 py-3 last:border-b-0">
                <UserAvatar user={data.users.find((u) => u.id === a.actorId)} size={28} />
                <div className="min-w-0 flex-1 text-sm">
                  {a.taskId && data.tasks.some((t) => t.id === a.taskId) ? <Link href={`/tasks/${a.taskId}`} className="hover:underline">{a.message}</Link> : a.message}
                </div>
                <time dateTime={a.at} title={new Date(a.at).toLocaleString()} className="shrink-0 text-[13px] text-muted">{relativeTime(a.at)}</time>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
