"use client";
import { useState } from "react";
import Link from "next/link";
import { Avatar, Button, Card, ColorDot, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import { ProjectFormModal } from "@/components/projects/ProjectFormModal";
import { projectProgress } from "@/lib/selectors";
import { useAppData } from "@/lib/store";
import type { ProjectStatus } from "@/lib/types";

export function ProjectsView() {
  const data = useAppData()!;
  const [tab, setTab] = useState<ProjectStatus>("active");
  const [creating, setCreating] = useState(false);
  const list = data.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" actions={<Button onClick={() => setCreating(true)}>New project</Button>} />
      <div className="mb-4">
        <Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} />
      </div>
      {list.length === 0 ? (
        <EmptyState
          title={tab === "active" ? "No active projects" : "No archived projects"}
          description={tab === "active" ? "Create a project to start tracking tasks." : "Archived projects appear here."}
          action={tab === "active" ? <Button onClick={() => setCreating(true)}>New project</Button> : undefined}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => {
            const pr = projectProgress(data, p);
            return (
              <li key={p.id}>
                <Card className="flex h-full flex-col gap-3 p-4">
                  <div className="flex items-center gap-2">
                    <ColorDot color={p.color} />
                    <Link href={`/projects/${p.id}`} className="font-semibold hover:text-primary hover:underline">{p.name}</Link>
                    <span className="ml-auto rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted">{p.key}</span>
                  </div>
                  <div className="flex -space-x-1.5">
                    {p.memberIds.map((id) => data.users.find((u) => u.id === id)).filter((u) => !!u).map((u) => <Avatar key={u.id} name={u.name} color={u.color} size={24} />)}
                  </div>
                  <ProgressBar value={pr.percent} label={`${p.name} progress`} />
                  <p className="text-xs text-muted">{pr.total - pr.done} open, {pr.done} done</p>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <ProjectFormModal open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
