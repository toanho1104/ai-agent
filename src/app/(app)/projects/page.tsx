import { Suspense } from "react";
import { ProjectsView } from "@/components/project/ProjectsView";
import { Spinner } from "@/components/ui";

export default function ProjectsPage() {
  return (
    <Suspense fallback={<Spinner label="Loading projects" />}>
      <ProjectsView />
    </Suspense>
  );
}
