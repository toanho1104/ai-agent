"use client";
import Link from "next/link";
import { useState } from "react";
import { Avatar, Badge, Button, Card, ColorDot, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import { useApp, useUi } from "@/components/AppContext";

export default function ProjectsPage() {
  const { data, users } = useApp();
  const { openProjectForm } = useUi();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const list = data.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" description="All the projects your team is working on." actions={<Button onClick={() => openProjectForm(null)}>New project</Button>} />
      <div className="mb-4"><Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} /></div>
      {list.length === 0 ? (
        <EmptyState title={tab === "active" ? "No active projects" : "No archived projects"} description={tab === "active" ? "Create a project to start tracking work." : "Archived projects show up here."} action={tab === "active" ? <Button onClick={() => openProjectForm(null)}>New project</Button> : undefined} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const tasks = data.tasks.filter((t) => t.projectId === p.id);
            const done = tasks.filter((t) => t.status === "done").length;
            const pct = tasks.length ? (done / tasks.length) * 100 : 0;
            return (
              <li key={p.id}>
                <Card className="h-full p-5 hover:bg-surface-2">
                  <Link href={`/projects/${p.id}`} className="flex h-full flex-col gap-3">
                    <div className="flex items-center gap-2"><ColorDot color={p.color} className="size-3" /><h2 className="text-[15px] font-semibold">{p.name}</h2><Badge>{p.key}</Badge></div>
                    <p className="line-clamp-2 text-[13px] text-muted">{p.description || "No description"}</p>
                    <div className="flex -space-x-1.5">{p.memberIds.map((id) => users.get(id)).filter((u) => !!u).map((u) => <Avatar key={u!.id} name={u!.name} color={u!.color} size={24} />)}</div>
                    <div className="mt-auto">
                      <div className="mb-1 flex justify-between text-xs text-muted"><span>{tasks.length - done} open · {done} done</span><span>{Math.round(pct)}%</span></div>
                      <ProgressBar value={pct} label={`${p.name} progress`} />
                    </div>
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
