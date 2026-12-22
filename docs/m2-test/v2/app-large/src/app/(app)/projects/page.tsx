"use client";
import Link from "next/link";
import { Loaded } from "@/components/app/Loaded";
import { Badge, Card, ColorDot, EmptyState, PageHeader } from "@/components/ui";
import { openTaskCount } from "@/lib/tasks";
import type { AppData, Project } from "@/lib/types";

function ProjectCard({ project, data }: { project: Project; data: AppData }) {
  const open = openTaskCount(data.tasks, project.id);
  return (
    <Link href={`/projects/${project.id}`} data-testid="project-card" className="block rounded-lg">
      <Card className="h-full p-5 hover:bg-surface-2">
        <div className="flex items-center gap-2">
          <ColorDot color={project.color} />
          <h3 className="text-[15px] font-semibold">{project.name}</h3>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Badge>{project.key}</Badge>
          {project.status === "archived" ? <Badge tone="warning">Archived</Badge> : null}
        </div>
        <p className="mt-3 text-[13px] text-muted"><span data-testid="project-open-count">{open}</span> open {open === 1 ? "task" : "tasks"}</p>
      </Card>
    </Link>
  );
}

export default function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" />
      <Loaded>
        {(data) => {
          const active = data.projects.filter((p) => p.status === "active");
          const archived = data.projects.filter((p) => p.status === "archived");
          return (
            <div className="space-y-6">
              {active.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{active.map((p) => <ProjectCard key={p.id} project={p} data={data} />)}</div>
              ) : <EmptyState title="No active projects" />}
              {archived.length ? (
                <section aria-labelledby="archived-heading">
                  <h2 id="archived-heading" className="mb-3 text-[15px] font-semibold">Archived</h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{archived.map((p) => <ProjectCard key={p.id} project={p} data={data} />)}</div>
                </section>
              ) : null}
            </div>
          );
        }}
      </Loaded>
    </>
  );
}
