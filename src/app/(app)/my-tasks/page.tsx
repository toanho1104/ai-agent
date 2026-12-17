import { Suspense } from "react";
import { MyTasksView } from "@/components/views/MyTasksView";
import { Spinner } from "@/components/ui";

export default function MyTasksPage() {
  return (
    <Suspense fallback={<Spinner label="Loading my tasks" />}>
      <MyTasksView />
    </Suspense>
  );
}
