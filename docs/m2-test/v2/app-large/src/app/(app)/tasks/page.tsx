"use client";
import Link from "next/link";
import { useState } from "react";
import { Loaded } from "@/components/app/Loaded";
import { PriorityBadge, StatusBadge } from "@/components/app/badges";
import { NewTaskModal } from "@/components/app/NewTaskModal";
import { Button, EmptyState, Input, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { todayISO } from "@/lib/clock";
import { useDebounced } from "@/lib/useDebounced";
import { filterTasks, formatDueDate, isOverdue, sortTasks, STATUS_LABEL, STATUSES, taskCode } from "@/lib/tasks";
import type { TaskStatus } from "@/lib/types";
import { TaskCount } from "./TaskCount";

export default function TasksPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<TaskStatus | "all">("all");
  const [open, setOpen] = useState(false);
  const search = useDebounced(query, 150);
  return (
    <>
      <PageHeader title="Tasks" actions={<Button data-testid="new-task-button" onClick={() => setOpen(true)}>New task</Button>} />
      <Loaded>
        {(data) => {
          const rows = sortTasks(filterTasks(data.tasks, data.projects, search, status), data.projects);
          const today = todayISO();
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Input data-testid="task-search" type="search" aria-label="Search tasks" placeholder="Search by code or title" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-xs" />
                <Select data-testid="task-status-filter" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus | "all")} className="max-w-44">
                  <option value="all">All statuses</option>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </Select>
              </div>
              <TaskCount n={rows.length} />
              {rows.length ? (
                <Table>
                  <thead><tr><Th>Code</Th><Th>Title</Th><Th>Project</Th><Th>Status</Th><Th>Priority</Th><Th>Assignee</Th><Th>Due</Th></tr></thead>
                  <tbody>
                    {rows.map((t) => {
                      const project = data.projects.find((p) => p.id === t.projectId);
                      const assignee = data.users.find((u) => u.id === t.assigneeId);
                      return (
                        <tr key={t.id} data-testid="task-row" className="hover:bg-surface-2">
                          <Td data-testid="task-code" className="font-mono text-[13px]">{taskCode(t, project)}</Td>
                          <Td><Link href={`/tasks/${t.id}`} className="font-medium hover:underline">{t.title}</Link></Td>
                          <Td>{project?.name ?? "—"}</Td>
                          <Td><StatusBadge status={t.status} /></Td>
                          <Td><PriorityBadge priority={t.priority} /></Td>
                          <Td>{assignee?.name ?? "Unassigned"}</Td>
                          <Td data-testid="task-due" className={isOverdue(t, today) ? "text-danger" : undefined}>{formatDueDate(t.dueDate)}</Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              ) : (
                <EmptyState title="No tasks match" description="Try changing the search or status filter." action={<Button variant="secondary" onClick={() => { setQuery(""); setStatus("all"); }}>Clear filters</Button>} />
              )}
              <NewTaskModal open={open} onClose={() => setOpen(false)} data={data} />
            </div>
          );
        }}
      </Loaded>
    </>
  );
}
