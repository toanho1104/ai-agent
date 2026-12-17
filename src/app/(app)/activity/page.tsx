"use client";
import { useState } from "react";
import Link from "next/link";
import { Avatar, Badge, Card, EmptyState, PageHeader, Select } from "@/components/ui";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import { useDB } from "@/lib/store";
import { LABEL_COLORS, type ActivityType } from "@/lib/types";

const TYPES: Array<[ActivityType, string]> = [
  ["task.created", "Task created"], ["task.updated", "Task updated"], ["task.status", "Status change"], ["task.deleted", "Task deleted"],
  ["comment.created", "Comment"], ["project.created", "Project created"], ["project.updated", "Project updated"], ["project.archived", "Project archived"],
  ["member.added", "Member added/changed"], ["member.removed", "Member removed"], ["label.changed", "Label change"],
];

export default function ActivityPage() {
  const d = useDB();
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const list = [...d.activity].filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  const current = now();
  return (
    <>
      <PageHeader title="Activity" description="Everything that happened, newest first." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select aria-label="Filter by project" className="w-48!" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="">All projects</option>
          {d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <Select aria-label="Filter by type" className="w-52!" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </div>
      {list.length === 0 ? <EmptyState title="No activity" description="Nothing matches these filters." /> : (
        <Card>
          <ul className="divide-y divide-border">
            {list.map((a) => {
              const actor = d.users.find((u) => u.id === a.actorId);
              const task = a.taskId ? d.tasks.find((t) => t.id === a.taskId) : null;
              return (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3 text-sm">
                  <Avatar name={actor?.name ?? "?"} color={actor?.color ?? LABEL_COLORS[7]} size={28} />
                  <div className="min-w-0 flex-1">
                    <p>{task ? <Link href={`/tasks/${task.id}`} className="hover:underline">{a.message}</Link> : a.message}</p>
                    <p className="text-[13px] text-muted"><time dateTime={a.at}>{relativeTime(a.at, current)}</time></p>
                  </div>
                  <Badge>{TYPES.find(([v]) => v === a.type)?.[1] ?? a.type}</Badge>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
