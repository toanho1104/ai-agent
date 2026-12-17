"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { setProjectArchived } from "@/lib/actions";
import { isOverdue, loggedMinutes } from "@/lib/stats";
import { formatMinutes } from "@/lib/dates";
import { mutate, useApp } from "@/components/app/AppProvider";
import { DueDate, PriorityBadge, STATUSES, SubtaskProgress, UserAvatar, taskCodeOf } from "@/components/app/common";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { data, today, fmt, confirm, openProject, openTask, toast } = useApp();
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" action={<Link href="/projects" className="text-primary hover:underline">Back to projects</Link>} />;
  const archived = project.status === "archived";
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const done = tasks.filter((t) => t.status === "done").length;
  const logged = tasks.reduce((s, t) => s + loggedMinutes(t), 0);
  const est = tasks.reduce((s, t) => s + (t.estimateHours ?? 0), 0);

  async function toggleArchive() {
    const ok = await confirm({
      title: archived ? "Unarchive project" : "Archive project",
      message: archived ? `Unarchive ${project!.name}? It becomes editable again.` : `Archive ${project!.name}? It becomes read-only: no new tasks and the board is disabled.`,
      confirmLabel: archived ? "Unarchive" : "Archive",
    });
    if (!ok) return;
    mutate((d, c) => setProjectArchived(d, project!.id, !archived, c));
    toast({ message: archived ? "Project unarchived" : "Project archived", tone: "success" });
  }

  const stats = [
    { label: "Tasks", value: tasks.length },
    { label: "Done", value: `${done} (${tasks.length ? Math.round((done / tasks.length) * 100) : 0}%)` },
    { label: "Overdue", value: tasks.filter((t) => isOverdue(t, today)).length },
    { label: "Logged / estimated", value: `${formatMinutes(logged)} / ${est}h` },
  ];
  return (
    <>
      <PageHeader
        title={project.name}
        description={project.description || undefined}
        actions={
          <>
            <Button variant="secondary" onClick={() => openProject({ projectId: project.id })}>Edit</Button>
            <Button variant="secondary" onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
            <Link href={`/projects/${project.id}/board`} className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover">Open board</Link>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-full" style={{ background: project.color }} /><span className="font-mono text-[13px] text-muted">{project.key}</span></span>
        {archived ? <Badge tone="warning">Archived (read-only)</Badge> : <Badge tone="success">Active</Badge>}
        <span className="flex gap-1.5">{project.memberIds.map((m) => data.users.find((u) => u.id === m)).filter((u) => !!u).map((u) => <Avatar key={u!.id} name={u!.name} color={u!.color} size={26} />)}</span>
        {!archived ? <Button size="sm" className="ml-auto" onClick={() => openTask({ projectId: project.id })}>New task</Button> : null}
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => <Card key={s.label} className="p-4"><p className="text-[13px] text-muted">{s.label}</p><p className="mt-1 text-lg font-semibold">{s.value}</p></Card>)}
      </div>
      <div className="mb-6"><ProgressBar label="Project completion" value={tasks.length ? (done / tasks.length) * 100 : 0} /></div>
      {tasks.length === 0 ? <EmptyState title="No tasks in this project" description={archived ? "This project is archived." : "Create the first task."} /> : (
        <div className="flex flex-col gap-4">
          {STATUSES.map((s) => {
            const list = tasks.filter((t) => t.status === s.id).sort((a, b) => a.order - b.order);
            return (
              <Card key={s.id}>
                <CardHeader title={<span className="flex items-center gap-2">{s.label} <Badge tone={s.tone}>{list.length}</Badge></span>} />
                {list.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No tasks.</p> : (
                  <ul className="divide-y divide-border">
                    {list.map((t) => (
                      <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                        <span className="font-mono text-[13px] text-muted">{taskCodeOf(data, t)}</span>
                        <Link href={`/tasks/${t.id}`} className="min-w-0 flex-1 truncate hover:underline">{t.title}</Link>
                        <SubtaskProgress task={t} />
                        <PriorityBadge priority={t.priority} />
                        <span className="text-[13px]"><DueDate task={t} today={today} fmt={fmt} /></span>
                        <UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={24} />
                      </li>
                    ))}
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
