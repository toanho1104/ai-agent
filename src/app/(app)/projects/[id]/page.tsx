import { Suspense } from "react";
import { ProjectOverview } from "@/components/project/ProjectOverview";
import { Spinner } from "@/components/ui";

export default function ProjectPage() {
  return (
    <Suspense fallback={<Spinner label="Loading project" />}>
      <ProjectOverview />
    </Suspense>
  );
}
