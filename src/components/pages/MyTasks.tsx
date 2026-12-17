"use client";
import Link from "next/link";
import { useData, useMe, useMutate, useToday } from "@/components/app/AppProvider";
import { FilterBar } from "@/components/app/FilterBar";
import { DueDate, PriorityBadge, useTaskCode } from "@/components/app/TaskBits";
import { useTaskFilters } from "@/components/app/useTaskFilters";
import { Button, Card, CardHeader, EmptyState, PageHeader, useToast } from "@/components/ui";
import { updateTask } from "@/lib/actions";
import { applyFilters, countActiveFilters, groupMyTasks, MY_TASK_GROUPS } from "@/lib/filters";

export function MyTasks() {
  const data = useData();
  const me = useMe();
  const today = useToday();
  const mutate = useMutate();
  const toast = useToast();
  const code = useTaskCode();
  const { filters, setFilters, clear } = useTaskFilters();
  const mine = data.tasks.filter((t) => t.assigneeId === me.id);
  const filtered = applyFilters(mine, { ...filters, assignee: "" }, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
  const groups = groupMyTasks(filtered, today, data.settings.weekStartsOn);
  const total = MY_TASK_GROUPS.reduce((s, g) => s + groups[g.id].length, 0);
  const active = countActiveFilters({ ...filters, assignee: "" }) > 0;
  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${me.name}`} />
      <FilterBar filters={filters} onChange={setFilters} onClear={clear} />
      {total === 0 ? (
        <EmptyState title={active ? "No tasks match these filters" : "You're all clear"} description={active ? "Try removing a filter." : "No open tasks are assigned to you."} action={active ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : undefined} />
      ) : (
        <div className="flex flex-col gap-4">
          {MY_TASK_GROUPS.filter((g) => groups[g.id].length > 0).map((g) => (
            <Card key={g.id}>
              <CardHeader title={`${g.label} (${groups[g.id].length})`} />
              <ul className="divide-y divide-border">
                {groups[g.id].map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                    <Button variant="secondary" size="sm" aria-label={`Mark ${code(t)} done`} onClick={() => { mutate((d, c) => updateTask(d, t.id, { status: "done" }, c)); toast({ message: `${code(t)} marked done`, tone: "success" }); }}>✓ Done</Button>
                    <Link href={`/tasks/${t.id}`} className="min-w-0 flex-1 truncate hover:underline"><span className="mr-2 font-mono text-xs text-muted">{code(t)}</span>{t.title}</Link>
                    <PriorityBadge priority={t.priority} />
                    <DueDate task={t} className="w-24 text-right text-xs" />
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
