"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Card, EmptyState, PageHeader, Select } from "@/components/ui";
import { relativeTime } from "@/lib/dates";
import type { ActivityType } from "@/lib/types";
import { useDB } from "@/components/app/context";

const TYPES: Array<[ActivityType, string]> = [
  ["task.created", "Task created"], ["task.updated", "Task updated"], ["task.deleted", "Task deleted"], ["task.status", "Status change"],
  ["project.created", "Project created"], ["project.updated", "Project updated"], ["project.archived", "Project archived"],
  ["comment.created", "Comment"], ["member.added", "Member added"], ["member.removed", "Member removed"], ["label.changed", "Label change"],
];

export default function ActivityPage() {
  const { data, now } = useDB();
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const list = [...data.activity].filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHeader title="Activity" description="Everything that happened, newest first" />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select aria-label="Project" value={project} onChange={(e) => setProject(e.target.value)} className="w-48"><option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)} className="w-48"><option value="">All types</option>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      </div>
      {list.length === 0 ? <EmptyState title="No activity" description="Nothing matches these filters." /> : (
        <Card>
          <ul className="divide-y divide-border">
            {list.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="flex items-center gap-2">
                  <Badge>{TYPES.find(([k]) => k === a.type)?.[1] ?? a.type}</Badge>
                  {a.taskId && data.tasks.some((t) => t.id === a.taskId) ? <Link href={`/tasks/${a.taskId}`} className="hover:underline">{a.message}</Link> : a.message}
                </span>
                <time dateTime={a.at} title={new Date(a.at).toLocaleString()} className="shrink-0 text-[13px] text-muted">{relativeTime(a.at, now())}</time>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
