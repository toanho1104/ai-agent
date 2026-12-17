"use client";
import { useState } from "react";
import { ActivityList } from "@/components/app/ActivityList";
import { useApp } from "@/components/app/context";
import { Card, EmptyState, PageHeader, Select } from "@/components/ui";
import type { ActivityType } from "@/lib/types";

const TYPES: Array<[ActivityType, string]> = [
  ["task.created", "Task created"], ["task.updated", "Task updated"], ["task.deleted", "Task deleted"], ["task.status", "Status change"],
  ["project.created", "Project created"], ["project.updated", "Project updated"], ["project.archived", "Project archived"],
  ["comment.created", "Comment"], ["member.added", "Member added"], ["member.removed", "Member removed"], ["member.updated", "Member updated"], ["label.changed", "Label changed"],
];

export default function ActivityPage() {
  const { data } = useApp();
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const items = data.activity.filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHeader title="Activity" />
      <div className="mb-4 flex gap-2">
        <Select aria-label="Project" className="w-48" value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select aria-label="Type" className="w-48" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      </div>
      {items.length === 0 ? <EmptyState title="No activity matches" /> : <Card><ActivityList items={items} /></Card>}
    </>
  );
}
