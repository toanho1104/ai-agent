"use client";
import Link from "next/link";
import { useState } from "react";
import { Avatar, Button, Card, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import { useApp } from "@/components/app/AppProvider";

export default function ProjectsPage() {
  const { data, openProject } = useApp();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const list = data.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" actions={<Button onClick={() => openProject()}>New project</Button>} />
      <div className="mb-4"><Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} /></div>
      {list.length === 0 ? (
        <EmptyState title={tab === "active" ? "No active projects" : "No archived projects"} description={tab === "active" ? "Create a project to start organizing tasks." : "Archived projects appear here."} action={tab === "active" ? <Button onClick={() => openProject()}>New project</Button> : undefined} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const tasks = data.tasks.filter((t) => t.projectId === p.id);
            const done = tasks.filter((t) => t.status === "done").length;
            const pct = tasks.length ? (done / tasks.length) * 100 : 0;
            return (
              <li key={p.id}>
                <Card className="h-full p-5 hover:bg-surface-2">
                  <Link href={`/projects/${p.id}`} className="block">
                    <div className="flex items-center gap-2">
                      <span aria-hidden className="size-3 rounded-full" style={{ background: p.color }} />
                      <h2 className="text-[15px] font-semibold">{p.name}</h2>
                      <span className="rounded-sm bg-surface-2 px-1.5 font-mono text-xs text-muted">{p.key}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-10 text-[13px] text-muted">{p.description || "No description."}</p>
                    <div className="mt-3 flex -space-x-1.5">
                      {p.memberIds.map((id) => data.users.find((u) => u.id === id)).filter((u) => !!u).map((u) => <span key={u!.id} className="rounded-full ring-2 ring-surface"><Avatar name={u!.name} color={u!.color} size={24} /></span>)}
                    </div>
                    <div className="mt-3 flex justify-between text-[13px] text-muted"><span>{tasks.length - done} open</span><span>{done} done</span></div>
                    <div className="mt-1.5"><ProgressBar label={`${p.name} progress`} value={pct} /></div>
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
