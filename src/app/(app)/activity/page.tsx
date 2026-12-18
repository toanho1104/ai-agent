"use client";
import { useState } from "react";
import { Avatar, Badge, Card, EmptyState, PageHeader, Select } from "@/components/ui";
import { useApp } from "@/components/AppContext";
import { useNow } from "@/lib/useNow";
import { relativeTime } from "@/lib/dates";
import type { ActivityType } from "@/lib/types";

const TYPES: Array<{ value: ActivityType; label: string }> = [
  { value: "task.created", label: "Task created" }, { value: "task.updated", label: "Task updated" }, { value: "task.deleted", label: "Task deleted" }, { value: "task.status", label: "Status change" },
  { value: "project.created", label: "Project created" }, { value: "project.updated", label: "Project updated" }, { value: "project.archived", label: "Project archived" },
  { value: "comment.created", label: "Comment" }, { value: "member.added", label: "Member added" }, { value: "member.removed", label: "Member removed" }, { value: "label.changed", label: "Label changed" },
];

export default function ActivityPage() {
  const app = useApp();
  const n = useNow(30000);
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const list = [...app.data.activity].filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHeader title="Activity" description="Everything that happened, newest first." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select aria-label="Filter by project" value={project} onChange={(e) => setProject(e.target.value)} className="w-52"><option value="">All projects</option>{app.data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value)} className="w-52"><option value="">All types</option>{TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Select>
      </div>
      {list.length === 0 ? <EmptyState title="No activity found" description="Try a different filter." /> : (
        <Card>
          <ul className="divide-y divide-border">
            {list.map((a) => {
              const u = app.users.get(a.actorId);
              return (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3 text-sm">
                  {u ? <Avatar name={u.name} color={u.color} size={28} /> : <Badge>?</Badge>}
                  <div className="flex-1"><p>{a.message}</p><p className="text-xs text-muted"><time dateTime={a.at} title={app.fmt(a.at.slice(0, 10))}>{relativeTime(a.at, n)}</time></p></div>
                  <Badge>{TYPES.find((t) => t.value === a.type)?.label ?? a.type}</Badge>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
