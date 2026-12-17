"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useData } from "@/components/app/AppProvider";
import { Avatar, Badge, Button, Card, ColorDot, EmptyState, PageHeader, ProgressBar, Tabs } from "@/components/ui";
import type { ProjectStatus } from "@/lib/types";
import { ProjectFormModal } from "./ProjectForm";

export function Projects() {
  const data = useData();
  const router = useRouter();
  const [tab, setTab] = useState<ProjectStatus>("active");
  const [creating, setCreating] = useState(false);
  const list = data.projects.filter((p) => p.status === tab);
  return (
    <>
      <PageHeader title="Projects" actions={<Button onClick={() => setCreating(true)}>New project</Button>} />
      <div className="mb-4"><Tabs label="Project status" value={tab} onChange={setTab} tabs={[{ id: "active", label: "Active" }, { id: "archived", label: "Archived" }]} /></div>
      {list.length === 0 ? (
        <EmptyState title={tab === "active" ? "No active projects" : "No archived projects"} description={tab === "active" ? "Create a project to start organising tasks." : "Archived projects appear here."} action={tab === "active" ? <Button onClick={() => setCreating(true)}>New project</Button> : undefined} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const ts = data.tasks.filter((t) => t.projectId === p.id);
            const done = ts.filter((t) => t.status === "done").length;
            const members = data.users.filter((u) => p.memberIds.includes(u.id));
            return (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="block rounded-lg">
                  <Card className="h-full p-5 transition-colors hover:bg-surface-2">
                    <div className="mb-3 flex items-center gap-2">
                      <ColorDot color={p.color} className="size-3" />
                      <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{p.name}</h2>
                      <Badge>{p.key}</Badge>
                    </div>
                    <div className="mb-3 flex -space-x-1.5">{members.slice(0, 5).map((u) => <span key={u.id} className="rounded-full ring-2 ring-surface"><Avatar name={u.name} color={u.color} size={24} /></span>)}{members.length > 5 ? <span className="pl-3 text-xs text-muted">+{members.length - 5}</span> : null}</div>
                    <p className="mb-2 text-[13px] text-muted">{ts.length - done} open · {done} done</p>
                    <ProgressBar value={ts.length ? (done / ts.length) * 100 : 0} label={`${p.name} progress`} />
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <ProjectFormModal open={creating} onClose={() => setCreating(false)} onSaved={(id) => router.push(`/projects/${id}`)} />
    </>
  );
}
