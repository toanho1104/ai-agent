"use client";
import { Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppContext";
import { FilterBar, useTaskFilters } from "@/components/FilterBar";
import { DueDate, LabelChip, PriorityBadge, StatusBadge, TaskLink } from "@/components/TaskBits";
import { filterTasks, groupMyTasks, hasFilters, type MyGroup } from "@/lib/filters";
import { updateTask } from "@/lib/ops";

const GROUPS: Array<{ id: MyGroup; label: string }> = [
  { id: "overdue", label: "Overdue" }, { id: "today", label: "Today" }, { id: "week", label: "This week" }, { id: "later", label: "Later" }, { id: "none", label: "No date" },
];

export default function MyTasksPage() {
  const app = useApp();
  const [filters, setFilters, clearFilters] = useTaskFilters();
  const ctx = { today: app.today, weekStartsOn: app.weekStartsOn, codeOf: app.code };
  const mine = app.data.tasks.filter((t) => t.assigneeId === app.me.id && t.status !== "done");
  const filtered = filterTasks(mine, { ...filters, assignee: "" }, ctx);
  const groups = groupMyTasks(filtered, ctx);
  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${app.me.name}`} />
      <FilterBar filters={filters} onChange={setFilters} onClear={clearFilters} hideAssignee />
      {mine.length === 0 ? <EmptyState title="You're all caught up" description="No open tasks are assigned to you." /> : filtered.length === 0 ? (
        <EmptyState title="No tasks match your filters" action={hasFilters(filters) ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : undefined} />
      ) : (
        <div className="flex flex-col gap-4">
          {GROUPS.filter((g) => groups[g.id].length > 0).map((g) => (
            <Card key={g.id}>
              <CardHeader title={`${g.label} (${groups[g.id].length})`} />
              <ul className="divide-y divide-border">
                {groups[g.id].map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                    <TaskLink task={t} />
                    <span className="flex flex-wrap items-center gap-2">
                      {t.labelIds.map((l) => app.labels.get(l)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}
                      <PriorityBadge priority={t.priority} /><StatusBadge status={t.status} /><DueDate task={t} />
                      <Button size="sm" variant="secondary" aria-label={`Mark ${app.code(t)} done`} onClick={() => app.act((d, a) => updateTask(d, t.id, { status: "done" }, a))}>Mark done</Button>
                    </span>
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
