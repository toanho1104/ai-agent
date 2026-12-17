import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { TeamView } from "@/components/views/TeamView";

export default function TeamPage() {
  return (
    <Suspense fallback={<Spinner label="Loading team" />}>
      <TeamView />
    </Suspense>
  );
}
