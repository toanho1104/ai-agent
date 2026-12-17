"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar, useToast } from "@/components/ui";
import { DueDate, PriorityBadge, TaskLabels, UserAvatar } from "@/components/app/shared";
import { useUi } from "@/components/app/UiProvider";
import { setProjectArchived } from "@/lib/actions";
import { todayISO } from "@/lib/clock";
import { STATUSES, STATUS_LABEL, isOverdue, sortByOrder, subtaskProgress } from "@/lib/selectors";
import { act, useDB } from "@/lib/store";

export default function ProjectOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const d = useDB();
  const ui = useUi();
  const toast = useToast();
  const project = d.projects.find((p) => p.id === id);
  if (!project) {
    return <EmptyState title="Project not found" description="It may have been removed." action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>} />;
  }
  const archived = project.status === "archived";
  const tasks = d.tasks.filter((t) => t.projectId === project.id);
  const today = todayISO();
  const done = tasks.filter((t) => t.status === "done").length;
  const overdue = tasks.filter((t) => isOverdue(t, today)).length;
  const members = project.memberIds.map((m) => d.users.find((u) => u.id === m)).filter((u) => !!u);

  const toggleArchive = async () => {
    const ok = await ui.confirm({
      title: archived ? "Unarchive project" : "Archive project",
      message: archived ? `Unarchive ${project.name}? It becomes editable again.` : `Archive ${project.name}? It becomes read-only: no new tasks and the board is disabled.`,
      confirmLabel: archived ? "Unarchive" : "Archive",
      danger: !archived,
    });
    if (!ok) return;
    act((x, actor) => setProjectArchived(x, project.id, !archived, actor));
    toast({ message: archived ? "Project unarchived" : "Project archived", tone: "success" });
  };

  return (
    <>
      <PageHeader
        title={project.name}
        description={project.description || "No description"}
        actions={
          <>
            <Button variant="secondary" onClick={() => ui.editProject(project)}>Edit</Button>
            <Button variant="secondary" onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
            <Button variant="secondary" disabled={archived} onClick={() => ui.newTask({ projectId: project.id })}>New task</Button>
            <Link href={`/projects/${project.id}/board`} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover">Open board</Link>
          </>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="inline-flex size-3 rounded-full" style={{ background: project.color }} aria-hidden />
        <Badge>{project.key}</Badge>
        {archived ? <Badge tone="warning">Archived (read-only)</Badge> : <Badge tone="success">Active</Badge>}
        <div className="flex -space-x-1.5" aria-label="Members">{members.map((u) => <span key={u.id} className="rounded-full ring-2 ring-bg"><Avatar name={u.name} color={u.color} size={26} /></span>)}</div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Total tasks", tasks.length], ["Done", done], ["Open", tasks.length - done], ["Overdue", overdue]].map(([l, v]) => (
          <Card key={l} className="p-5"><p className="text-[13px] text-muted">{l}</p><p className="mt-1 text-2xl font-semibold">{v}</p></Card>
        ))}
      </div>
      <div className="mb-6 max-w-md"><ProgressBar value={tasks.length ? (done / tasks.length) * 100 : 0} label="Project completion" /></div>
      {tasks.length === 0 ? (
        <EmptyState title="No tasks yet" description="Add the first task to this project." action={archived ? undefined : <Button onClick={() => ui.newTask({ projectId: project.id })}>New task</Button>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {STATUSES.map((s) => {
            const list = sortByOrder(tasks.filter((t) => t.status === s));
            return (
              <Card key={s}>
                <CardHeader title={STATUS_LABEL[s]} description={`${list.length} task${list.length === 1 ? "" : "s"}`} />
                {list.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No tasks</p> : (
                  <ul className="divide-y divide-border">
                    {list.map((t) => {
                      const sp = subtaskProgress(t);
                      return (
                        <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
                          <Link href={`/tasks/${t.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline"><span className="mr-2 text-muted">{project.key}-{t.number}</span>{t.title}</Link>
                          {sp.total ? <span className="text-xs text-muted">{sp.done}/{sp.total}</span> : null}
                          <PriorityBadge priority={t.priority} />
                          <TaskLabels task={t} />
                          <span className="text-[13px]"><DueDate date={t.dueDate} overdue={isOverdue(t, today)} /></span>
                          <UserAvatar user={d.users.find((u) => u.id === t.assigneeId)} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
