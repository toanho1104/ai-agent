"use client";
import { useState } from "react";
import Link from "next/link";
import { Avatar, Button, Card, ColorDot, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";

export default function ProjectsPage() {
  const { data } = useApp();
  const { openProjectForm } = useUi();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const projects = data.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" description="Everything your team is working on." actions={<Button onClick={() => openProjectForm()}>New project</Button>} />
      <div className="mb-4"><Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} /></div>
      {projects.length === 0 ? (
        <EmptyState title={tab === "active" ? "No active projects" : "No archived projects"} description={tab === "active" ? "Create a project to start tracking tasks." : "Archived projects appear here."} action={tab === "active" ? <Button onClick={() => openProjectForm()}>New project</Button> : undefined} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const tasks = data.tasks.filter((t) => t.projectId === p.id);
            const done = tasks.filter((t) => t.status === "done").length;
            const members = data.users.filter((u) => p.memberIds.includes(u.id));
            return (
              <li key={p.id}>
                <Card className="h-full p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/projects/${p.id}`} className="flex items-center gap-2 text-[15px] font-semibold hover:underline"><ColorDot color={p.color} />{p.name}</Link>
                    <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted">{p.key}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 min-h-10 text-[13px] text-muted">{p.description || "No description"}</p>
                  <div className="mt-3 flex -space-x-1.5">{members.map((u) => <span key={u.id} className="rounded-full ring-2 ring-surface"><Avatar name={u.name} color={u.color} size={26} /></span>)}</div>
                  <div className="mt-4 flex justify-between text-[13px] text-muted"><span>{tasks.length - done} open · {done} done</span><span>{tasks.length ? Math.round((done / tasks.length) * 100) : 0}%</span></div>
                  <div className="mt-1.5"><ProgressBar value={tasks.length ? (done / tasks.length) * 100 : 0} label={`${p.name} progress`} /></div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
