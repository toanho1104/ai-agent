"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, ColorDot, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";
import { STATUS_LABEL, STATUSES } from "@/lib/filters";
import { taskCode } from "@/lib/ops";
import { taskMinutes } from "@/lib/stats";
import { DueDate, PriorityBadge, UserAvatar } from "@/components/app/common";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { data, actions, today } = useApp();
  const { openProjectForm, openTaskForm, confirm } = useUi();
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" description="It may have been removed." action={<Link href="/projects"><Button variant="secondary">Back to projects</Button></Link>} />;

  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const done = tasks.filter((t) => t.status === "done").length;
  const archived = project.status === "archived";
  const members = data.users.filter((u) => project.memberIds.includes(u.id));
  const overdue = tasks.filter((t) => t.status !== "done" && t.dueDate && t.dueDate < today).length;
  const logged = Math.round((tasks.reduce((s, t) => s + taskMinutes(t), 0) / 60) * 10) / 10;

  const toggleArchive = async () => {
    const ok = await confirm({
      title: archived ? "Unarchive project" : "Archive project",
      message: archived ? `Unarchive “${project.name}”? Tasks can be created and edited again.` : `Archive “${project.name}”? It becomes read-only: no new tasks and the board is disabled.`,
      confirmLabel: archived ? "Unarchive" : "Archive",
      danger: !archived,
    });
    if (ok) actions.setProjectArchived(project.id, !archived);
  };

  return (
    <>
      <PageHeader
        title={project.name}
        description={project.description || undefined}
        actions={
          <>
            <Button variant="secondary" onClick={() => openProjectForm({ projectId: project.id })}>Edit</Button>
            <Button variant="secondary" onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
            <Link href={`/projects/${project.id}/board`}><Button>Open board</Button></Link>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5"><ColorDot color={project.color} /><span className="font-mono">{project.key}</span></span>
        {archived ? <Badge tone="warning">Archived · read-only</Badge> : <Badge tone="success">Active</Badge>}
        <span className="flex -space-x-1.5">{members.map((u) => <span key={u.id} className="rounded-full ring-2 ring-bg"><Avatar name={u.name} color={u.color} size={26} /></span>)}</span>
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Tasks", tasks.length], ["Done", `${done} (${tasks.length ? Math.round((done / tasks.length) * 100) : 0}%)`], ["Overdue", overdue], ["Hours logged", logged]].map(([l, v]) => (
          <Card key={l} className="p-5"><p className="text-[13px] text-muted">{l}</p><p className="mt-1 text-xl font-semibold">{v}</p></Card>
        ))}
      </div>
      <div className="mb-6"><ProgressBar value={tasks.length ? (done / tasks.length) * 100 : 0} label="Project completion" /></div>
      <div className="space-y-6">
        {STATUSES.map((s) => {
          const list = tasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
          return (
            <Card key={s}>
              <CardHeader title={`${STATUS_LABEL[s]} (${list.length})`} actions={!archived ? <Button size="sm" variant="secondary" onClick={() => openTaskForm({ projectId: project.id, status: s })}>Add task</Button> : undefined} />
              {list.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No tasks in this status.</p> : (
                <ul>
                  {list.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 border-b border-border px-5 py-2.5 last:border-b-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-mono text-xs text-muted">{taskCode(data, t)}</span>
                        <Link href={`/tasks/${t.id}`} className="truncate hover:underline">{t.title}</Link>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 text-[13px]"><PriorityBadge priority={t.priority} /><DueDate task={t} /><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={24} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
