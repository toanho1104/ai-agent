"use client";
import { useState } from "react";
import { ActivityList } from "@/components/app/ActivityList";
import { useData } from "@/components/app/AppProvider";
import { Card, EmptyState, Field, PageHeader, Select } from "@/components/ui";
import type { ActivityType } from "@/lib/types";

const TYPES: Array<{ id: ActivityType | ""; label: string }> = [
  { id: "", label: "All types" }, { id: "task.created", label: "Task created" }, { id: "task.updated", label: "Task updated" }, { id: "task.status", label: "Status change" },
  { id: "task.deleted", label: "Task deleted" }, { id: "comment.created", label: "Comment" }, { id: "project.created", label: "Project created" }, { id: "project.updated", label: "Project updated" },
  { id: "project.archived", label: "Project archived" }, { id: "member.added", label: "Member added" }, { id: "member.removed", label: "Member removed" }, { id: "label.changed", label: "Label changed" },
];

export function ActivityPage() {
  const data = useData();
  const [project, setProject] = useState("");
  const [type, setType] = useState("");
  const items = data.activity.filter((a) => (!project || a.projectId === project) && (!type || a.type === type)).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <PageHeader title="Activity" />
      <div className="mb-4 flex flex-wrap gap-3">
        <Field label="Project" className="w-52">{(p) => <Select {...p} value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>}</Field>
        <Field label="Type" className="w-52">{(p) => <Select {...p} value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>}</Field>
      </div>
      {items.length === 0 ? <EmptyState title="No activity" description="Nothing matches these filters." /> : <Card><ActivityList items={items} /></Card>}
    </>
  );
}
