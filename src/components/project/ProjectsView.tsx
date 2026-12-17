"use client";
import { useState } from "react";
import { Button, EmptyState, PageHeader, Tabs } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import type { Project } from "@/lib/types";
import { useLoaded } from "@/store/hooks";
import { ProjectCard } from "./ProjectCard";
import { ProjectFormModal } from "./ProjectFormModal";
import { useProjectArchive } from "./useProjectArchive";

type Tab = "active" | "archived";

export function ProjectsView() {
  const d = useLoaded();
  const [tab, setTab] = useState<Tab>("active");
  const [form, setForm] = useState<{ project?: Project } | null>(null);
  const toggleArchive = useProjectArchive();
  const list = d.projects.filter((p) => p.status === tab);
  const count = (s: Tab) => d.projects.filter((p) => p.status === s).length;
  return (
    <div>
      <PageHeader
        title="Projects"
        description="Group tasks by project."
        actions={<Button onClick={() => setForm({})}><IconPlus size={16} />New project</Button>}
      />
      <div className="mb-4">
        <Tabs
          label="Project status"
          value={tab}
          onChange={setTab}
          tabs={[{ id: "active", label: `Active (${count("active")})` }, { id: "archived", label: `Archived (${count("archived")})` }]}
        />
      </div>
      {list.length === 0 ? (
        <EmptyState
          title={tab === "active" ? "No active projects" : "No archived projects"}
          description={tab === "active" ? "Create a project to start tracking tasks." : "Archived projects are read-only and show up here."}
          action={tab === "active" ? <Button onClick={() => setForm({})}>New project</Button> : undefined}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={`${tab} projects`}>
          {list.map((p) => (
            <li key={p.id}><ProjectCard project={p} onEdit={(x) => setForm({ project: x })} onToggleArchive={toggleArchive} /></li>
          ))}
        </ul>
      )}
      <ProjectFormModal open={form !== null} project={form?.project} onClose={() => setForm(null)} />
    </div>
  );
}
