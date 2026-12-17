"use client";
import { useMemo } from "react";
import { useApp } from "@/components/app/context";
import { FilterBar, useFilters } from "@/components/app/FilterBar";
import { TaskRow } from "@/components/app/TaskRow";
import { Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import * as A from "@/lib/actions";
import { weekRange } from "@/lib/dates";
import { applyFilters, EMPTY_FILTERS, hasFilters } from "@/lib/filters";

export default function MyTasks() {
  const { data, me, today, run } = useApp();
  const { filters, setFilters } = useFilters();
  const groups = useMemo(() => {
    const [, we] = weekRange(today, data.settings.weekStartsOn);
    const mine = applyFilters(data.tasks.filter((t) => t.assigneeId === me.id && t.status !== "done"), filters, { projects: data.projects, today, weekStartsOn: data.settings.weekStartsOn })
      .sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"));
    const by = (fn: (d: string) => boolean) => mine.filter((t) => t.dueDate && fn(t.dueDate));
    return [
      { title: "Overdue", tasks: by((d) => d < today) },
      { title: "Today", tasks: by((d) => d === today) },
      { title: "This week", tasks: by((d) => d > today && d <= we) },
      { title: "Later", tasks: by((d) => d > today && d > we) },
      { title: "No date", tasks: mine.filter((t) => !t.dueDate) },
    ];
  }, [data, me.id, today, filters]);
  const total = groups.reduce((n, g) => n + g.tasks.length, 0);
  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${me.name}`} />
      <FilterBar filters={filters} setFilters={setFilters} />
      {total === 0 ? (
        hasFilters(filters) ? <EmptyState title="No tasks match these filters" action={<Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>} /> : <EmptyState title="You're all clear" description="No open tasks are assigned to you." />
      ) : (
        <div className="flex flex-col gap-4">
          {groups.filter((g) => g.tasks.length).map((g) => (
            <Card key={g.title}>
              <CardHeader title={`${g.title} (${g.tasks.length})`} />
              <ul className="divide-y divide-border">
                {g.tasks.map((t) => (
                  <TaskRow key={t.id} task={t} extra={<Button size="sm" variant="secondary" disabled={data.projects.find((p) => p.id === t.projectId)?.status === "archived"} aria-label={`Mark ${t.title} done`} onClick={() => run((d, c) => A.updateTask(d, t.id, { status: "done" }, c))}>✓ Done</Button>} />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
