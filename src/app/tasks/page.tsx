"use client";
import { Button, PageHeader } from "@/components/ui";
import { useUI } from "@/components/app/context";
import { TasksTable } from "@/components/tasks/TasksTable";

export default function TasksPage() {
  const ui = useUI();
  return (
    <>
      <PageHeader title="Tasks" description="All tasks across projects" actions={<Button onClick={() => ui.openTask()}>New task</Button>} />
      <TasksTable />
    </>
  );
}
