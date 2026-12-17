"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { FilterBar, useTaskFilters } from "@/components/app/filters";
import { DueDate, PriorityBadge, ProjectChip } from "@/components/app/common";
import { filterTasks, groupMyTask, MY_GROUPS, type MyTaskGroup } from "@/lib/filters";
import { taskCode } from "@/lib/ops";

const GROUP_LABEL: Record<MyTaskGroup, string> = { overdue: "Overdue", today: "Today", week: "This week", later: "Later", none: "No date" };

export default function MyTasksPage() {
  const { data, me, actions, today } = useApp();
  const fs = useTaskFilters();
  const weekStartsOn = data.settings.weekStartsOn;
  const groups = useMemo(() => {
    const mine = data.tasks.filter((t) => t.assigneeId === me.id && t.status !== "done");
    const filtered = filterTasks(mine, { ...fs.filters, assignee: "" }, { today, weekStartsOn, projects: data.projects });
    return MY_GROUPS.map((g) => ({ g, tasks: filtered.filter((t) => groupMyTask(t, today, weekStartsOn) === g).sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9")) })).filter((x) => x.tasks.length);
  }, [data, me.id, fs.filters, today, weekStartsOn]);

  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${me.name}.`} />
      <FilterBar hide={["assignee"]} filterState={fs} />
      {groups.length === 0 ? (
        fs.active ? (
          <EmptyState title="No tasks match these filters" action={<Button variant="secondary" onClick={fs.clear}>Clear filters</Button>} />
        ) : (
          <EmptyState title="You're all caught up" description="No open tasks are assigned to you." />
        )
      ) : (
        <div className="space-y-6">
          {groups.map(({ g, tasks }) => (
            <Card key={g}>
              <CardHeader title={`${GROUP_LABEL[g]} (${tasks.length})`} />
              <ul>
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 border-b border-border px-5 py-2.5 last:border-b-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-mono text-xs text-muted">{taskCode(data, t)}</span>
                      <Link href={`/tasks/${t.id}`} className="truncate hover:underline">{t.title}</Link>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[13px]">
                      <span className="hidden sm:inline"><ProjectChip project={data.projects.find((p) => p.id === t.projectId)} /></span>
                      <PriorityBadge priority={t.priority} />
                      <DueDate task={t} />
                      <Button size="sm" variant="secondary" onClick={() => actions.updateTask(t.id, { status: "done" })} aria-label={`Mark ${taskCode(data, t)} done`}>Mark done</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
