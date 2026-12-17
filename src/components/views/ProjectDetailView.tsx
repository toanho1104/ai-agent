"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar, Badge, Button, Card, ColorDot, ConfirmDialog, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { ProjectFormModal } from "@/components/projects/ProjectFormModal";
import { STATUS_LABELS } from "@/components/tasks/badges";
import { TaskListItem } from "@/components/tasks/TaskListItem";
import { useTaskModal } from "@/components/shell/AppProviders";
import { todayISO } from "@/lib/dates";
import { setProjectArchived } from "@/lib/mutations";
import { useAppData, useUpdate } from "@/lib/store";
import { projectStats } from "@/lib/stats";
import type { TaskStatus } from "@/lib/types";

export function ProjectDetailView() {
  const { id } = useParams<{ id: string }>();
  const data = useAppData()!;
  const update = useUpdate();
  const modal = useTaskModal();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" description="It may have been removed." action={<Link href="/projects" className="text-primary underline">Back to projects</Link>} />;

  const today = todayISO();
  const archived = project.status === "archived";
  const s = projectStats(data, project.id, today)[0]!;
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const stat = (label: string, v: string | number) => (
    <Card className="p-4"><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 text-xl font-semibold">{v}</dd></Card>
  );
  return (
    <>
      <PageHeader
        title={project.name}
        description={project.key}
        actions={<>
          <Link href={`/projects/${project.id}/board`} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover">Open board</Link>
          {archived ? null : <Button variant="secondary" onClick={() => modal.open({ projectId: project.id })}>New task</Button>}
          <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="secondary" onClick={() => setConfirm(true)}>{archived ? "Unarchive" : "Archive"}</Button>
        </>}
      />
      {archived ? <div role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This project is archived and read-only.</div> : null}
      <div className="mb-4 flex items-center gap-2"><ColorDot color={project.color} /><p className="text-sm">{project.description || <span className="text-muted">No description</span>}</p></div>
      <div className="mb-6 flex items-center gap-2" aria-label="Members" role="group">
        {project.memberIds.map((uid) => data.users.find((u) => u.id === uid)).filter((u) => !!u).map((u) => (
          <span key={u.id} className="inline-flex items-center gap-1.5 text-sm"><Avatar name={u.name} color={u.color} size={24} />{u.name}</span>
        ))}
        {project.memberIds.length === 0 ? <span className="text-sm text-muted">No members</span> : null}
      </div>
      <dl className="mb-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stat("Total tasks", s.total)}{stat("Done", s.done)}{stat("Overdue", s.overdue)}{stat("Progress", `${s.pct}%`)}
      </dl>
      <div className="mb-8"><ProgressBar value={s.pct} label="Project progress" /></div>
      {tasks.length === 0 ? (
        <EmptyState title="No tasks yet" description={archived ? "This project has no tasks." : "Create the first task for this project."} action={archived ? undefined : <Button onClick={() => modal.open({ projectId: project.id })}>New task</Button>} />
      ) : (
        (Object.keys(STATUS_LABELS) as TaskStatus[]).map((st) => {
          const group = tasks.filter((t) => t.status === st).sort((a, b) => a.order - b.order);
          return (
            <section key={st} aria-labelledby={`st-${st}`} className="mb-6">
              <h2 id={`st-${st}`} className="mb-2 flex items-center gap-2 text-sm font-semibold">{STATUS_LABELS[st]} <Badge>{group.length}</Badge></h2>
              {group.length ? (
                <ul className="rounded-lg border border-border bg-surface">{group.map((t) => <TaskListItem key={t.id} data={data} task={t} today={today} />)}</ul>
              ) : <p className="text-[13px] text-muted">No tasks</p>}
            </section>
          );
        })
      )}
      <ProjectFormModal open={editing} onClose={() => setEditing(false)} projectId={project.id} />
      <ConfirmDialog
        open={confirm}
        title={archived ? "Unarchive project" : "Archive project"}
        message={archived ? `Unarchive ${project.name}? It becomes editable again.` : `Archive ${project.name}? It becomes read-only and tasks can no longer be added.`}
        confirmLabel={archived ? "Unarchive" : "Archive"}
        danger={!archived}
        onCancel={() => setConfirm(false)}
        onConfirm={() => { update((d) => setProjectArchived(d, project.id, !archived)); setConfirm(false); }}
      />
    </>
  );
}
