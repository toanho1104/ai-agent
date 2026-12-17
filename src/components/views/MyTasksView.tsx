"use client";
import { Button, EmptyState, PageHeader } from "@/components/ui";
import { TaskFilterBar, useTaskFilters } from "@/components/tasks/TaskFilterBar";
import { TaskListItem } from "@/components/tasks/TaskListItem";
import { todayISO } from "@/lib/dates";
import { BUCKETS, BUCKET_LABELS, groupByDue } from "@/lib/dashboard";
import { filterTasks } from "@/lib/filters";
import { updateTask } from "@/lib/mutations";
import { isLocked } from "@/lib/internal";
import { taskCode } from "@/lib/selectors";
import { useAppData, useUpdate } from "@/lib/store";

export function MyTasksView() {
  const data = useAppData()!;
  const update = useUpdate();
  const { filters, clear } = useTaskFilters();
  const today = todayISO();
  const ws = data.settings.weekStartsOn;
  const mine = data.tasks.filter((t) => t.assigneeId === data.settings.currentUserId && t.status !== "done");
  const groups = groupByDue(filterTasks(data, mine, filters, today, ws), today, ws);
  const locked = mine.filter((t) => isLocked(data, t.projectId)).length;
  const empty = BUCKETS.every((b) => groups[b].length === 0);
  return (
    <>
      <PageHeader title="My tasks" description="Your open tasks, grouped by due date" />
      {locked ? <p role="status" className="mb-3 text-sm text-muted">{locked} task{locked === 1 ? "" : "s"} in archived projects cannot be marked done.</p> : null}
      <TaskFilterBar hide={["assignee", "status"]} />
      {empty ? (
        <EmptyState
          title={mine.length ? "No tasks match" : "Nothing on your plate"}
          description={mine.length ? "Try clearing the filters." : "Tasks assigned to you will show up here."}
          action={mine.length ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        BUCKETS.filter((b) => groups[b].length).map((b) => (
          <section key={b} aria-labelledby={`g-${b}`} className="mb-6">
            <h2 id={`g-${b}`} className="mb-2 text-sm font-semibold">{BUCKET_LABELS[b]} <span className="font-normal text-muted">({groups[b].length})</span></h2>
            <ul className="rounded-lg border border-border bg-surface">
              {groups[b].map((t) => (
                <TaskListItem key={t.id} data={data} task={t} today={today} action={
                  <Button size="sm" variant="secondary" aria-label={`Mark ${taskCode(data, t)} done`} disabled={isLocked(data, t.projectId)} title={isLocked(data, t.projectId) ? "This project is archived" : undefined} onClick={() => update((d) => updateTask(d, t.id, { status: "done" }))}>Mark done</Button>
                } />
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
