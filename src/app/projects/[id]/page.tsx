"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar, useToast } from "@/components/ui";
import { STATUSES, STATUS_LABEL, taskCode } from "@/lib/filters";
import * as M from "@/lib/mutations";
import { isOverdue, loggedMinutes } from "@/lib/stats";
import { formatDuration } from "@/lib/dates";
import { useDB, useUI } from "@/components/app/context";
import { DueText, PriorityBadge, UserAvatar } from "@/components/tasks/bits";

export default function ProjectOverview() {
  const { id } = useParams<{ id: string }>();
  const { data, today, run } = useDB();
  const ui = useUI();
  const router = useRouter();
  const toast = useToast();
  const p = data.projects.find((x) => x.id === id);
  if (!p) return <EmptyState title="Project not found" description="It may have been deleted." action={<Button onClick={() => router.push("/projects")}>Back to projects</Button>} />;
  const ts = data.tasks.filter((t) => t.projectId === p.id);
  const done = ts.filter((t) => t.status === "done").length;
  const archived = p.status === "archived";
  const stats = [
    ["Total", ts.length], ["Done", done], ["Overdue", ts.filter((t) => isOverdue(t, today)).length],
    ["Logged", formatDuration(ts.reduce((a, t) => a + loggedMinutes(t), 0))],
  ];
  const toggleArchive = async () => {
    const ok = await ui.confirm({ title: archived ? "Unarchive project" : "Archive project", message: archived ? `Unarchive ${p.name}? It becomes editable again.` : `Archive ${p.name}? It becomes read-only: no new tasks and the board is disabled.`, confirmLabel: archived ? "Unarchive" : "Archive" });
    if (ok) { run((d, c) => M.setProjectArchived(d, p.id, !archived, c)); toast({ message: archived ? "Project unarchived" : "Project archived", tone: "success" }); }
  };
  return (
    <>
      <PageHeader
        title={p.name}
        description={`${p.key}${archived ? " · Archived" : ""}`}
        actions={<>
          <Button variant="secondary" onClick={() => ui.openProject(p.id)}>Edit</Button>
          <Button variant="secondary" onClick={toggleArchive}>{archived ? "Unarchive" : "Archive"}</Button>
          <Link href={`/projects/${p.id}/board`}><Button>Open board</Button></Link>
          <Button disabled={archived} onClick={() => ui.openTask({ projectId: p.id })}>New task</Button>
        </>}
      />
      {archived ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-[13px] text-warning">This project is archived and read-only.</p> : null}
      <Card className="mb-6 p-5">
        <p className="text-sm">{p.description || <span className="text-muted">No description</span>}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-muted">Members</span>
          {p.memberIds.map((mid) => data.users.find((u) => u.id === mid)).filter((u) => !!u).map((u) => <span key={u.id} className="inline-flex items-center gap-1.5 rounded-full border border-border py-0.5 pl-0.5 pr-2.5 text-[13px]"><Avatar name={u.name} color={u.color} size={22} />{u.name}</span>)}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted">{k}</dt><dd className="text-xl font-semibold">{v}</dd></div>)}
        </dl>
        <div className="mt-4"><ProgressBar value={ts.length ? (done / ts.length) * 100 : 0} label="Project completion" /></div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {STATUSES.map((s) => {
          const list = ts.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
          return (
            <Card key={s}>
              <CardHeader title={<span className="flex items-center gap-2">{STATUS_LABEL[s]}<Badge>{list.length}</Badge></span>} />
              {list.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No tasks</p> : (
                <ul className="divide-y divide-border">
                  {list.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                      <Link href={`/tasks/${t.id}`} className="hover:underline"><span className="font-mono text-xs text-muted">{taskCode(t, data.projects)}</span> {t.title}</Link>
                      <span className="flex shrink-0 items-center gap-2 text-[13px]"><PriorityBadge priority={t.priority} /><DueText task={t} /><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} /></span>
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
