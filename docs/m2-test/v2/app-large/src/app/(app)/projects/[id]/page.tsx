"use client";
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { Loaded } from "@/components/app/Loaded";
import { StatusBadge } from "@/components/app/badges";
import { Avatar, Badge, Button, Card, CardHeader, ColorDot, EmptyState, Modal, PageHeader } from "@/components/ui";
import { now } from "@/lib/clock";
import { updateData } from "@/lib/store";
import { setProjectStatus, sortTasks, taskCode } from "@/lib/tasks";
import { isOverEstimate, projectLoggedHours } from "@/lib/workload";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [confirming, setConfirming] = useState(false);
  return (
    <Loaded>
      {(data) => {
        const project = data.projects.find((p) => p.id === id);
        if (!project) {
          return <div data-testid="not-found"><EmptyState title="Project not found" action={<Link href="/projects" className="text-primary underline">Back to projects</Link>} /></div>;
        }
        const members = project.memberIds.map((m) => data.users.find((u) => u.id === m)).filter((u) => !!u);
        const tasks = sortTasks(data.tasks.filter((t) => t.projectId === project.id), data.projects);
        return (
          <div className="space-y-6">
            <PageHeader title={project.name} description={project.description} actions={<><ColorDot color={project.color} /><Badge>{project.key}</Badge>{project.status === "archived" ? <Badge tone="warning">Archived</Badge> : null}{project.status === "archived"
              ? <Button variant="secondary" data-testid="project-unarchive-button" onClick={() => setConfirming(true)}>Unarchive</Button>
              : <Button variant="secondary" data-testid="project-archive-button" onClick={() => setConfirming(true)}>Archive</Button>}</>} />
            <Modal
              open={confirming}
              onClose={() => setConfirming(false)}
              title={project.status === "archived" ? "Unarchive project" : "Archive project"}
              footer={<><Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button><Button data-testid="confirm-button" onClick={() => { updateData((d) => setProjectStatus(d, project.id, project.status === "archived" ? "active" : "archived", now())); setConfirming(false); }}>{project.status === "archived" ? "Unarchive" : "Archive"}</Button></>}
            >
              <p className="text-sm">{project.status === "archived" ? `Unarchive ${project.name}? Its tasks become editable again.` : `Archive ${project.name}? Its tasks become read-only and no new tasks can be added.`}</p>
            </Modal>
            <Card>
              <CardHeader title="Members" />
              <ul className="flex flex-wrap gap-4 p-5">
                {members.map((u) => (
                  <li key={u.id} data-testid="project-member" className="flex items-center gap-2 text-sm"><Avatar name={u.name} color={u.color} />{u.name}</li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Tasks" description={`${projectLoggedHours(data.tasks, project.id)}h logged`} />
              {tasks.length ? (
                <ul>
                  {tasks.map((t) => (
                    <li key={t.id} data-testid="task-row" className="flex items-center gap-3 border-b border-border px-5 py-3 last:border-b-0">
                      <span data-testid="task-code" className="w-20 shrink-0 font-mono text-[13px] text-muted">{taskCode(t, project)}</span>
                      <Link href={`/tasks/${t.id}`} className="flex-1 hover:underline">{t.title}</Link>
                      {isOverEstimate(t) ? <Badge tone="warning">Over estimate</Badge> : null}
                      <StatusBadge status={t.status} />
                    </li>
                  ))}
                </ul>
              ) : <div className="p-5"><EmptyState title="No tasks yet" /></div>}
            </Card>
          </div>
        );
      }}
    </Loaded>
  );
}
