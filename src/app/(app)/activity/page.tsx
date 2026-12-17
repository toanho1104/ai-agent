"use client";
import Link from "next/link";
import { useState } from "react";
import { Avatar, Card, EmptyState, PageHeader, Select } from "@/components/ui";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import type { ActivityType } from "@/lib/types";
import { useApp } from "@/components/app/AppProvider";

const TYPES: Array<{ id: ActivityType; label: string }> = [
  { id: "task.created", label: "Task created" }, { id: "task.updated", label: "Task updated" }, { id: "task.deleted", label: "Task deleted" }, { id: "task.status", label: "Status change" },
  { id: "project.created", label: "Project created" }, { id: "project.updated", label: "Project updated" }, { id: "project.archived", label: "Project archived" },
  { id: "comment.created", label: "Comment" }, { id: "member.added", label: "Member added" }, { id: "member.removed", label: "Member removed" }, { id: "label.changed", label: "Label changed" },
];

export default function ActivityPage() {
  const { data } = useApp();
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const list = [...data.activity].filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHeader title="Activity" description="Everything that happened, newest first" />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select aria-label="Filter by project" className="w-48" value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select aria-label="Filter by type" className="w-48" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>
      </div>
      {list.length === 0 ? <EmptyState title="No activity" description="Nothing matches these filters." /> : (
        <Card>
          <ul className="divide-y divide-border">
            {list.map((a) => {
              const u = data.users.find((x) => x.id === a.actorId);
              const taskExists = a.taskId && data.tasks.some((t) => t.id === a.taskId);
              return (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <Avatar name={u?.name ?? "?"} color={u?.color ?? "#64748b"} size={26} />
                  <span className="min-w-0 flex-1">{taskExists ? <Link href={`/tasks/${a.taskId}`} className="hover:underline">{a.message}</Link> : a.message}</span>
                  <time dateTime={a.at} title={new Date(a.at).toLocaleString()} className="shrink-0 text-xs text-muted">{relativeTime(a.at, now())}</time>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
