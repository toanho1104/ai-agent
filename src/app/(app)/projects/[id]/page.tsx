"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, ColorDot, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { useApp, useConfirm, useUi } from "@/components/AppContext";
import { AssigneeAvatar, DueDate, PriorityBadge, SubtaskProgress, TaskLink } from "@/components/TaskBits";
import { isOverdue } from "@/lib/filters";
import { STATUS_LABEL, STATUS_ORDER, setProjectArchived } from "@/lib/ops";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const app = useApp();
  const confirm = useConfirm();
  const { openProjectForm, openTaskForm } = useUi();
  const project = app.projects.get(id);
  if (!project) return <EmptyState title="Project not found" description="It may have been removed." action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>} />;
  const tasks = app.data.tasks.filter((t) => t.projectId === project.id);
  const done = tasks.filter((t) => t.status === "done").length;
  const archived = project.status === "archived";
  const pct = tasks.length ? (done / tasks.length) * 100 : 0;

  async function toggleArchive() {
    const ok = await confirm({
      title: archived ? "Unarchive project" : "Archive project",
      message: archived ? `Unarchive ${project!.name}? It becomes editable again.` : `Archive ${project!.name}? It becomes read-only: no new tasks and the board is disabled.`,
      confirmLabel: archived ? "Unarchive" : "Archive",
    });
    if (ok) app.act((d, actor) => setProjectArchived(d, project!.id, !archived, actor));
  }

  return (
    <>
      <PageHeader
        title={project.name}
        description={project.description || "No description"}
        actions={
          <>
            <Button variant="secondary" onClick={() => openProjectForm(project.id)}>Edit</Button>
            <Button variant="secondary" onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
            <Button variant="secondary" disabled={archived} onClick={() => openTaskForm({ projectId: project.id })}>New task</Button>
            <Link href={`/projects/${project.id}/board`} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover">Open board</Link>
          </>
        }
      />
      {archived ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This project is archived and read-only.</p> : null}
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2"><ColorDot color={project.color} className="size-3" /><Badge>{project.key}</Badge><Badge tone={archived ? "warning" : "success"}>{archived ? "Archived" : "Active"}</Badge></div>
          <h2 className="mb-2 text-[15px] font-semibold">Members</h2>
          <ul className="flex flex-wrap gap-2">
            {project.memberIds.map((m) => app.users.get(m)).filter((u) => !!u).map((u) => <li key={u!.id} className="flex items-center gap-1.5 text-[13px]"><Avatar name={u!.name} color={u!.color} size={22} />{u!.name}</li>)}
          </ul>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 text-[15px] font-semibold">Stats</h2>
          <dl className="mb-3 grid grid-cols-4 gap-3 text-center">
            {[["Total", tasks.length], ["Open", tasks.length - done], ["Done", done], ["Overdue", tasks.filter((t) => isOverdue(t, app.today)).length]].map(([l, v]) => (
              <div key={l}><dt className="text-xs text-muted">{l}</dt><dd className="text-xl font-semibold">{v}</dd></div>
            ))}
          </dl>
          <ProgressBar value={pct} label="Project completion" />
        </Card>
      </div>
      {tasks.length === 0 ? <EmptyState title="No tasks yet" description="Add the first task to this project." action={archived ? undefined : <Button onClick={() => openTaskForm({ projectId: project.id })}>New task</Button>} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {STATUS_ORDER.map((s) => {
            const list = tasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
            return (
              <Card key={s}>
                <CardHeader title={`${STATUS_LABEL[s]} (${list.length})`} />
                <ul className="divide-y divide-border">
                  {list.length === 0 ? <li className="px-5 py-4 text-[13px] text-muted">No tasks</li> : null}
                  {list.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <TaskLink task={t} />
                      <span className="flex shrink-0 items-center gap-2"><SubtaskProgress task={t} /><PriorityBadge priority={t.priority} /><DueDate task={t} /><AssigneeAvatar userId={t.assigneeId} /></span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
