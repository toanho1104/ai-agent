"use client";
import Link from "next/link";
import { useState } from "react";
import { useData, useMutate, useToday } from "@/components/app/AppProvider";
import { useConfirm } from "@/components/app/ConfirmProvider";
import { NotFound } from "@/components/app/NotFound";
import { DueDate, PriorityBadge, UserAvatar, useTaskCode } from "@/components/app/TaskBits";
import { useTaskModal } from "@/components/app/TaskModal";
import { Avatar, Badge, Button, Card, CardHeader, ColorDot, EmptyState, ProgressBar } from "@/components/ui";
import { setProjectArchived } from "@/lib/actions";
import { STATUSES, STATUS_LABEL } from "@/lib/constants";
import { loggedMinutes } from "@/lib/stats";
import { ProjectFormModal } from "./ProjectForm";

export function ProjectDetail({ id }: { id: string }) {
  const data = useData();
  const mutate = useMutate();
  const confirm = useConfirm();
  const { openNew } = useTaskModal();
  const code = useTaskCode();
  const today = useToday();
  const [editing, setEditing] = useState(false);
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <NotFound what="Project" href="/projects" back="Back to projects" />;
  const archived = project.status === "archived";
  const tasks = data.tasks.filter((t) => t.projectId === id);
  const done = tasks.filter((t) => t.status === "done").length;
  const overdue = tasks.filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today).length;
  const hours = Math.round((tasks.reduce((s, t) => s + loggedMinutes(t), 0) / 60) * 10) / 10;
  const members = data.users.filter((u) => project.memberIds.includes(u.id));

  async function toggleArchive() {
    const ok = await confirm({ title: archived ? "Unarchive project" : "Archive project", message: archived ? `Unarchive ${project!.name}? It becomes editable again.` : `Archive ${project!.name}? It becomes read-only: no new tasks and the board is disabled.`, confirmLabel: archived ? "Unarchive" : "Archive", danger: !archived });
    if (ok) mutate((d, c) => setProjectArchived(d, id, !archived, c));
  }
  const stats = [["Tasks", tasks.length], ["Open", tasks.length - done], ["Done", done], ["Overdue", overdue], ["Logged hours", hours]];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><ColorDot color={project.color} className="size-3.5" /><h1 className="text-xl font-semibold tracking-tight">{project.name}</h1><Badge>{project.key}</Badge>{archived ? <Badge tone="warning">Archived</Badge> : null}</div>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">{project.description || "No description."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/projects/${id}/board`} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover">Open board</Link>
          <Button variant="secondary" disabled={archived} onClick={() => openNew({ projectId: id })}>New task</Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
          <Button variant={archived ? "secondary" : "danger"} onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
        </div>
      </div>
      {archived ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This project is archived and read-only.</p> : null}
      <div className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([l, v]) => <Card key={l} className="p-4"><p className="text-xs text-muted">{l}</p><p className="text-xl font-semibold">{v}</p></Card>)}
        <Card className="p-4"><p className="mb-2 text-xs text-muted">Members</p><div className="flex -space-x-1.5">{members.map((u) => <span key={u.id} className="rounded-full ring-2 ring-surface"><Avatar name={u.name} color={u.color} size={24} /></span>)}</div></Card>
      </div>
      <div className="mb-6"><ProgressBar value={tasks.length ? (done / tasks.length) * 100 : 0} label="Project completion" /></div>
      {tasks.length === 0 ? <EmptyState title="No tasks yet" description="Create the first task for this project." action={archived ? undefined : <Button onClick={() => openNew({ projectId: id })}>New task</Button>} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {STATUSES.map((s) => {
            const list = tasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
            return (
              <Card key={s}>
                <CardHeader title={`${STATUS_LABEL[s]} (${list.length})`} />
                {list.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No tasks.</p> : (
                  <ul className="divide-y divide-border">
                    {list.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                        <Link href={`/tasks/${t.id}`} className="min-w-0 truncate hover:underline"><span className="mr-2 font-mono text-xs text-muted">{code(t)}</span>{t.title}</Link>
                        <span className="flex shrink-0 items-center gap-2"><PriorityBadge priority={t.priority} /><DueDate task={t} className="text-xs" /><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} /></span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
      <ProjectFormModal open={editing} onClose={() => setEditing(false)} project={project} />
    </>
  );
}
