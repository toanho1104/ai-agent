import { Suspense } from "react";
import { TasksTableView } from "@/components/views/TasksTableView";
import { Spinner } from "@/components/ui";

export default function TasksTablePage() {
  return (
    <Suspense fallback={<Spinner label="Loading tasks" />}>
      <TasksTableView />
    </Suspense>
  );
}
