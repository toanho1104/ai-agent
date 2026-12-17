"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { STATUS_LABEL, STATUSES } from "@/components/task/shared";
import { TaskCard } from "@/components/task/TaskCard";
import { useUI } from "@/components/ui-state";
import { projectCounts } from "@/lib/stats";
import { useLoaded } from "@/store/hooks";
import { ProjectFormModal } from "./ProjectFormModal";
import { useProjectArchive } from "./useProjectArchive";

export function ProjectOverview() {
  const params = useParams<{ id: string }>();
  const d = useLoaded();
  const ui = useUI();
  const toggleArchive = useProjectArchive();
  const [editing, setEditing] = useState(false);
  const project = d.projects.find((p) => p.id === params.id);

  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        description="This project does not exist or was removed."
        action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>}
      />
    );
  }
  const archived = project.status === "archived";
  const c = projectCounts(d, project.id);
  const members = project.memberIds.map((id) => d.users.find((u) => u.id === id)).filter((u) => !!u);
  const tasks = d.tasks.filter((t) => t.projectId === project.id);
  const boardHref = `/projects/${project.id}/board`;
  return (
    <div>
      <PageHeader
        title={project.name}
        description={project.description || undefined}
        actions={
          <>
            {archived ? <Badge>Read-only</Badge> : null}
            <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="secondary" onClick={() => toggleArchive(project)}>{archived ? "Unarchive" : "Archive"}</Button>
            {archived ? (
              <Button variant="secondary" disabled aria-label="Open board (disabled: project is archived)">Open board</Button>
            ) : (
              <Link href={boardHref} className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-text hover:bg-surface-2">Open board</Link>
            )}
            <Button disabled={archived} onClick={() => ui.openTaskForm({ projectId: project.id })}>New task</Button>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-[13px] text-muted">Key</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-sm">
            <span aria-hidden className="inline-block size-3 rounded-full" style={{ background: project.color }} />{project.key}
          </p>
          <p className="mt-4 text-[13px] text-muted">Members</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {members.length === 0 ? <span className="text-sm text-muted">No members</span> : members.map((u) => <Avatar key={u.id} name={u.name} color={u.color} size={28} />)}
          </div>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <dl className="grid grid-cols-4 gap-4 text-center">
            {[["Total", c.total], ["Open", c.open], ["Done", c.done], ["Complete", `${c.pct}%`]].map(([k, v]) => (
              <div key={k}><dt className="text-[13px] text-muted">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-4"><ProgressBar value={c.pct} label={`${project.name} progress`} /></div>
        </Card>
      </div>
      {tasks.length === 0 ? (
        <EmptyState title="No tasks yet" description="Tasks created in this project will be grouped by status here." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((s) => {
            const list = tasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
            return (
              <Card key={s}>
                <CardHeader title={`${STATUS_LABEL[s]} (${list.length})`} />
                <div className="p-3">
                  {list.length === 0 ? (
                    <EmptyState title={`No ${STATUS_LABEL[s].toLowerCase()} tasks`} />
                  ) : (
                    <ul className="flex flex-col gap-2" aria-label={`${STATUS_LABEL[s]} tasks`}>
                      {list.map((t) => (
                        <li key={t.id}><TaskCard task={t} onOpen={(task) => ui.openTaskForm({ taskId: task.id })} /></li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <ProjectFormModal open={editing} project={project} onClose={() => setEditing(false)} />
    </div>
  );
}
