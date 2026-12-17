"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { UserAvatar } from "@/components/app/bits";
import { useApp, useTaskForm } from "@/components/app/context";
import { ProjectModal } from "@/components/app/ProjectModal";
import { NotFound } from "@/components/app/Shell";
import { TaskRow } from "@/components/app/TaskRow";
import { Badge, Button, Card, CardHeader, ColorDot, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import * as A from "@/lib/actions";
import { STATUSES, STATUS_LABEL } from "@/lib/labels";
import { projectStats } from "@/lib/stats";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { data, run, confirm, today } = useApp();
  const openTask = useTaskForm();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const p = data.projects.find((x) => x.id === id);
  if (!p) return <NotFound what="Project" />;
  const archived = p.status === "archived";
  const s = projectStats([p], data.tasks.filter((t) => t.projectId === p.id), today)[0]!;
  const toggleArchive = async () => {
    const ok = await confirm({ title: archived ? "Unarchive project" : "Archive project", message: archived ? `Unarchive ${p.name}? It becomes editable again.` : `Archive ${p.name}? It becomes read-only: no new tasks and the board is disabled.`, confirmLabel: archived ? "Unarchive" : "Archive", danger: false });
    if (ok) run((d, c) => A.setProjectArchived(d, p.id, !archived, c));
  };
  return (
    <>
      <PageHeader
        title={`${p.name}`}
        description={p.description}
        actions={<>
          <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="secondary" onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
          <Button variant="secondary" onClick={() => openTask({ projectId: p.id })} disabled={archived}>New task</Button>
          <Button onClick={() => router.push(`/projects/${p.id}/board`)}>Open board</Button>
        </>}
      />
      <div className="mb-4 flex items-center gap-2 text-[13px] text-muted"><ColorDot color={p.color} /><span className="font-mono">{p.key}</span>{archived ? <Badge tone="warning">Archived (read-only)</Badge> : null}</div>
      <Card className="mb-6 grid gap-4 p-5 sm:grid-cols-4">
        <div><p className="text-[13px] text-muted">Tasks</p><p className="text-xl font-semibold">{s.total}</p></div>
        <div><p className="text-[13px] text-muted">Done</p><p className="text-xl font-semibold">{s.done} ({s.pct}%)</p></div>
        <div><p className="text-[13px] text-muted">Overdue</p><p className={`text-xl font-semibold ${s.overdue ? "text-danger" : ""}`}>{s.overdue}</p></div>
        <div><p className="text-[13px] text-muted">Hours logged / estimated</p><p className="text-xl font-semibold">{s.loggedH} / {s.estimateH}</p></div>
        <div className="sm:col-span-4"><ProgressBar value={s.pct} label="Completion" /></div>
        <div className="flex items-center gap-2 sm:col-span-4"><span className="text-[13px] text-muted">Members</span>{p.memberIds.map((m) => <UserAvatar key={m} user={data.users.find((u) => u.id === m)} />)}</div>
      </Card>
      {s.total === 0 ? <EmptyState title="No tasks yet" description="Create the first task for this project." action={archived ? undefined : <Button onClick={() => openTask({ projectId: p.id })}>New task</Button>} /> : (
        <div className="flex flex-col gap-4">
          {STATUSES.map((st) => {
            const ts = data.tasks.filter((t) => t.projectId === p.id && t.status === st).sort((a, b) => a.order - b.order);
            return (
              <Card key={st}>
                <CardHeader title={`${STATUS_LABEL[st]} (${ts.length})`} />
                {ts.length ? <ul className="divide-y divide-border">{ts.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <p className="px-5 py-3 text-[13px] text-muted">No tasks.</p>}
              </Card>
            );
          })}
        </div>
      )}
      <p className="mt-4 text-[13px]"><Link href={`/tasks?project=${p.id}`} className="text-primary hover:underline">View in tasks table</Link></p>
      <ProjectModal open={editing} project={p} onClose={() => setEditing(false)} />
    </>
  );
}
