"use client";
import { useState } from "react";
import Link from "next/link";
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import { useUi } from "@/components/app/UiProvider";
import { useDB } from "@/lib/store";

export default function ProjectsPage() {
  const d = useDB();
  const ui = useUi();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const projects = d.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" description="All projects in your workspace." actions={<Button onClick={() => ui.editProject(null)}>New project</Button>} />
      <div className="mb-4"><Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} /></div>
      {projects.length === 0 ? (
        <EmptyState
          title={tab === "active" ? "No active projects" : "No archived projects"}
          description={tab === "active" ? "Create a project to start organizing tasks." : "Archived projects appear here."}
          action={tab === "active" ? <Button onClick={() => ui.editProject(null)}>New project</Button> : undefined}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const ts = d.tasks.filter((t) => t.projectId === p.id);
            const done = ts.filter((t) => t.status === "done").length;
            const members = p.memberIds.map((id) => d.users.find((u) => u.id === id)).filter((u) => !!u);
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="rounded-lg">
                <Card className="flex h-full flex-col gap-3 p-5 transition-colors hover:bg-surface-2" style={{ borderTop: `3px solid ${p.color}` }}>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[15px] font-semibold">{p.name}</h2>
                    <Badge>{p.key}</Badge>
                  </div>
                  <p className="line-clamp-2 min-h-10 text-[13px] text-muted">{p.description || "No description"}</p>
                  <div className="flex -space-x-1.5">{members.slice(0, 5).map((u) => <span key={u.id} className="rounded-full ring-2 ring-surface"><Avatar name={u.name} color={u.color} size={24} /></span>)}</div>
                  <ProgressBar value={ts.length ? (done / ts.length) * 100 : 0} label={`${p.name} progress`} />
                  <p className="text-[13px] text-muted">{ts.length - done} open · {done} done</p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
