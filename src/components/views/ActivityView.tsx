"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, EmptyState, PageHeader, Select, Button } from "@/components/ui";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import type { ActivityType } from "@/lib/types";
import { useLoaded, useTaskLookup } from "@/store/hooks";
import { UserAvatar } from "@/components/task/shared";

const TYPE_GROUPS: Array<{ id: string; label: string; types: ActivityType[] }> = [
  { id: "tasks", label: "Tasks (created, updated, deleted)", types: ["task.created", "task.updated", "task.deleted"] },
  { id: "status", label: "Status changes", types: ["task.status"] },
  { id: "comments", label: "Comments", types: ["comment.created", "comment.deleted"] },
  { id: "projects", label: "Projects (created, updated, archived)", types: ["project.created", "project.updated", "project.archived"] },
  { id: "members", label: "Members (added, removed, updated)", types: ["member.added", "member.removed", "member.updated"] },
  { id: "labels", label: "Labels", types: ["label.changed"] },
];

export function ActivityView() {
  const d = useLoaded();
  const lookup = useTaskLookup();
  const [project, setProject] = useState("");
  const [group, setGroup] = useState("");
  const absoluteFmt = useMemo(() => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }), []);

  const types = TYPE_GROUPS.find((g) => g.id === group)?.types;
  const rows = d.activity
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => (!project || a.projectId === project) && (!types || types.includes(a.type)))
    .sort((x, y) => (x.a.at < y.a.at ? 1 : x.a.at > y.a.at ? -1 : y.i - x.i))
    .map(({ a }) => a);
  const current = now();
  const taskIds = new Set(d.tasks.map((t) => t.id));
  const filtered = project !== "" || group !== "";
  const absolute = (iso: string) => {
    const t = Date.parse(iso);
    return Number.isNaN(t) ? "" : absoluteFmt.format(t);
  };

  return (
    <div>
      <PageHeader title="Activity" description="Everything that happened, newest first" />
      <div className="mb-4 flex flex-wrap gap-3">
        <Select aria-label="Filter by project" value={project} onChange={(e) => setProject(e.target.value)} className="h-9 w-56">
          <option value="">All projects</option>
          {d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <Select aria-label="Filter by type" value={group} onChange={(e) => setGroup(e.target.value)} className="h-9 w-64">
          <option value="">All types</option>
          {TYPE_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </Select>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title={filtered ? "No activity matches these filters" : "No activity yet"}
          description={filtered ? "Try a different project or type." : "Changes to tasks, projects and members show up here."}
          action={filtered ? <Button variant="secondary" onClick={() => { setProject(""); setGroup(""); }}>Clear filters</Button> : undefined}
        />
      ) : (
        <Card>
          <ul className="divide-y divide-border" aria-label="Activity log">
            {rows.map((a) => {
              const p = a.projectId ? lookup.project(a.projectId) : undefined;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <UserAvatar userId={a.actorId} />
                  <div className="min-w-0 flex-1 basis-64 text-sm">
                    <span>{a.message}</span>
                    {a.taskId && taskIds.has(a.taskId) ? (
                      <Link href={`/tasks/${a.taskId}`} className="ml-2 text-[13px] text-primary hover:underline">View task</Link>
                    ) : null}
                  </div>
                  {p ? <span className="text-[13px] text-muted">{p.name}</span> : null}
                  <time dateTime={a.at} title={absolute(a.at)} className="w-32 text-right text-[13px] text-muted">{relativeTime(a.at, current)}</time>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
