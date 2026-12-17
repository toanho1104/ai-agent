"use client";
import Link from "next/link";
import { Avatar, Badge, Button, Card, ProgressBar } from "@/components/ui";
import { projectCounts } from "@/lib/stats";
import type { Project } from "@/lib/types";
import { useLoaded } from "@/store/hooks";

export function ProjectCard({ project, onEdit, onToggleArchive }: { project: Project; onEdit: (p: Project) => void; onToggleArchive: (p: Project) => void }) {
  const d = useLoaded();
  const c = projectCounts(d, project.id);
  const members = project.memberIds.map((id) => d.users.find((u) => u.id === id)).filter((u) => !!u);
  const archived = project.status === "archived";
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="mt-1 h-8 w-1.5 shrink-0 rounded-full" style={{ background: project.color }} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold">
            <Link href={`/projects/${project.id}`} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{project.name}</Link>
          </h3>
          <p className="font-mono text-xs text-muted">{project.key}</p>
        </div>
        {archived ? <Badge>Read-only</Badge> : null}
      </div>
      <div className="flex items-center gap-1" aria-label="Members">
        {members.length === 0 ? <span className="text-xs text-muted">No members</span> : members.map((u) => <Avatar key={u.id} name={u.name} color={u.color} size={24} />)}
      </div>
      <div className="flex gap-4 text-[13px] text-muted">
        <span><span className="font-medium text-text">{c.open}</span> open</span>
        <span><span className="font-medium text-text">{c.done}</span> done</span>
      </div>
      <ProgressBar value={c.pct} label={`${project.name} progress`} />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={() => onEdit(project)} aria-label={`Edit ${project.name}`}>Edit</Button>
        <Button size="sm" variant="secondary" onClick={() => onToggleArchive(project)} aria-label={`${archived ? "Unarchive" : "Archive"} ${project.name}`}>
          {archived ? "Unarchive" : "Archive"}
        </Button>
      </div>
    </Card>
  );
}
