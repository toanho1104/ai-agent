import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { ActivityView } from "@/components/views/ActivityView";

export default function ActivityPage() {
  return (
    <Suspense fallback={<Spinner label="Loading activity" />}>
      <ActivityView />
    </Suspense>
  );
}
