"use client";
import Link from "next/link";
import { Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { updateTask } from "@/lib/actions";
import { filterTasks, hasActiveFilters } from "@/lib/filters";
import { MY_GROUPS, groupMyTasks } from "@/lib/stats";
import { mutate, useApp } from "@/components/app/AppProvider";
import { FilterBar, useUrlFilters } from "@/components/app/FilterBar";
import { DueDate, PriorityBadge, StatusBadge, taskCodeOf } from "@/components/app/common";

export default function MyTasksPage() {
  const { data, me, today, fmt, toast } = useApp();
  const { filters, setFilters } = useUrlFilters();
  const mine = data.tasks.filter((t) => t.assigneeId === me.id && t.status !== "done");
  const f = { ...filters, assignee: "" };
  const filtered = filterTasks(mine, f, { data, today, weekStartsOn: data.settings.weekStartsOn });
  const groups = groupMyTasks(filtered, today, data.settings.weekStartsOn);
  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${me.name}`} />
      <FilterBar filters={filters} onChange={setFilters} hideAssignee />
      {filtered.length === 0 ? (
        <EmptyState title={hasActiveFilters(filters) ? "No tasks match these filters" : "You're all caught up"} description={hasActiveFilters(filters) ? "Clear some filters to see more." : "No open tasks are assigned to you."} />
      ) : (
        <div className="flex flex-col gap-4">
          {MY_GROUPS.filter((g) => groups[g.id].length > 0).map((g) => (
            <Card key={g.id}>
              <CardHeader title={`${g.label} (${groups[g.id].length})`} />
              <ul className="divide-y divide-border">
                {groups[g.id].map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                    <span className="font-mono text-[13px] text-muted">{taskCodeOf(data, t)}</span>
                    <Link href={`/tasks/${t.id}`} className="min-w-0 flex-1 truncate hover:underline">{t.title}</Link>
                    <StatusBadge status={t.status} />
                    <PriorityBadge priority={t.priority} />
                    <span className="text-[13px]"><DueDate task={t} today={today} fmt={fmt} /></span>
                    <Button size="sm" variant="secondary" aria-label={`Mark ${taskCodeOf(data, t)} done`}
                      onClick={() => { mutate((d, c) => updateTask(d, t.id, { status: "done" }, c)); toast({ message: `${taskCodeOf(data, t)} marked done`, tone: "success", action: { label: "Undo", onClick: () => mutate((d, c) => updateTask(d, t.id, { status: t.status }, c)) } }); }}>
                      ✓ Done
                    </Button>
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
