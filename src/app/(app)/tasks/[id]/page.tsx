import { Suspense } from "react";
import { TaskDetail } from "@/components/task/TaskDetail";
import { Spinner } from "@/components/ui";

export default function TaskPage() {
  return (
    <Suspense fallback={<Spinner label="Loading task" />}>
      <TaskDetail />
    </Suspense>
  );
}
