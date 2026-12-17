"use client";
import Link from "next/link";
import { useState } from "react";
import { UserAvatar } from "@/components/app/bits";
import { useApp } from "@/components/app/context";
import { ProjectModal } from "@/components/app/ProjectModal";
import { Button, Card, ColorDot, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import type { ProjectStatus } from "@/lib/types";

export default function Projects() {
  const { data } = useApp();
  const [tab, setTab] = useState<ProjectStatus>("active");
  const [creating, setCreating] = useState(false);
  const list = data.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" actions={<Button onClick={() => setCreating(true)}>New project</Button>} />
      <div className="mb-4"><Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} /></div>
      {list.length === 0 ? <EmptyState title={tab === "active" ? "No active projects" : "No archived projects"} description={tab === "active" ? "Create a project to start tracking tasks." : undefined} action={tab === "active" ? <Button onClick={() => setCreating(true)}>New project</Button> : undefined} /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const ts = data.tasks.filter((t) => t.projectId === p.id);
            const done = ts.filter((t) => t.status === "done").length;
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="rounded-lg">
                <Card className="h-full p-5 hover:bg-surface-2">
                  <div className="flex items-center gap-2"><ColorDot color={p.color} /><h2 className="text-[15px] font-semibold">{p.name}</h2><span className="rounded-sm bg-surface-2 px-1.5 font-mono text-xs text-muted">{p.key}</span></div>
                  <div className="mt-3 flex -space-x-1.5">{p.memberIds.map((id) => <UserAvatar key={id} user={data.users.find((u) => u.id === id)} />)}</div>
                  <p className="mt-3 text-[13px] text-muted">{ts.length - done} open · {done} done</p>
                  <div className="mt-2"><ProgressBar value={ts.length ? (done / ts.length) * 100 : 0} label={`${p.name} progress`} /></div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <ProjectModal open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
