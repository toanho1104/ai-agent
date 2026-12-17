"use client";
import Link from "next/link";
import { DueDate, PriorityBadge, StatusBadge, TaskCode } from "@/components/task/shared";
import { TaskFilterBar } from "@/components/task/TaskFilterBar";
import { useTaskFilters } from "@/components/task/useTaskFilters";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { filterTasks, hasActiveFilters } from "@/lib/filters";
import { groupMyTasks, MY_TASK_GROUPS } from "@/lib/views";
import { useActions } from "@/store/actions";
import { useCurrentUser, useFmt, useLoaded } from "@/store/hooks";

export function MyTasksView() {
  const d = useLoaded();
  const me = useCurrentUser();
  const fmt = useFmt();
  const actions = useActions();
  const { filters, setFilters, clear } = useTaskFilters();

  const filtered = filterTasks(d.tasks, filters, { projects: d.projects, today: fmt.today, weekStartsOn: fmt.weekStartsOn });
  const groups = groupMyTasks(filtered, me.id, fmt.today, fmt.weekStartsOn);
  const total = MY_TASK_GROUPS.reduce((n, g) => n + groups[g.key].length, 0);
  const active = hasActiveFilters(filters);
  const archivedIds = new Set(d.projects.filter((p) => p.status === "archived").map((p) => p.id));

  return (
    <div>
      <PageHeader title="My tasks" description={`${total} open ${total === 1 ? "task" : "tasks"} assigned to you`} />
      <div className="mb-4"><TaskFilterBar filters={filters} setFilters={setFilters} /></div>
      {total === 0 ? (
        <EmptyState
          title={active ? "No tasks match these filters" : "Nothing on your plate"}
          description={active ? "Try removing a filter." : "Tasks assigned to you that are not done show up here."}
          action={active ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {MY_TASK_GROUPS.filter((g) => groups[g.key].length > 0).map((g) => (
            <section key={g.key} aria-labelledby={`mytasks-${g.key}`}>
              <h2 id={`mytasks-${g.key}`} className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <span className={g.key === "overdue" ? "text-danger" : undefined}>{g.label}</span>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{groups[g.key].length}</span>
              </h2>
              <Card>
                <ul className="divide-y divide-border">
                  {groups[g.key].map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <TaskCode task={t} />
                      <Link href={`/tasks/${t.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary hover:underline">{t.title}</Link>
                      <StatusBadge status={t.status} />
                      <PriorityBadge priority={t.priority} />
                      <span className="w-40 text-right text-[13px]"><DueDate task={t} /></span>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Mark ${t.title} done`}
                        disabled={archivedIds.has(t.projectId)}
                        title={archivedIds.has(t.projectId) ? "This project is archived and read-only" : undefined}
                        onClick={() => actions.updateTask(t.id, { status: "done" })}>
                        Mark done
                      </Button>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
