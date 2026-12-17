"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, EmptyState, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { Board } from "@/components/app/Board";
import { FilterBar, useTaskFilters } from "@/components/app/filters";
import { useUi } from "@/components/app/ui-context";

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useApp();
  const { openTaskForm } = useUi();
  const fs = useTaskFilters();
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <EmptyState title="Project not found" action={<Link href="/projects"><Button variant="secondary">Back to projects</Button></Link>} />;
  const archived = project.status === "archived";
  return (
    <>
      <PageHeader
        title={`${project.name} board`}
        description={archived ? undefined : "Drag cards between columns, or use the arrow buttons on a focused card."}
        actions={
          <>
            <Link href={`/projects/${project.id}`}><Button variant="secondary">Overview</Button></Link>
            <Button disabled={archived} onClick={() => openTaskForm({ projectId: project.id })}>New task</Button>
          </>
        }
      />
      {archived ? <p className="mb-4"><Badge tone="warning">This project is archived. The board is read-only.</Badge></p> : null}
      <FilterBar hide={["project"]} filterState={fs} />
      <Board project={project} filters={fs.filters} filtersActive={fs.active} onClear={fs.clear} />
    </>
  );
}
