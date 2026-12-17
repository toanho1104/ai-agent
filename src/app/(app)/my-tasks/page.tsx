"use client";
import Link from "next/link";
import { Button, Card, CardHeader, EmptyState, PageHeader, useToast } from "@/components/ui";
import { FilterBar } from "@/components/app/FilterBar";
import { useFilters } from "@/components/app/useFilters";
import { DueDate, PriorityBadge, TaskLabels, useTaskCode } from "@/components/app/shared";
import { updateTask } from "@/lib/actions";
import { todayISO } from "@/lib/clock";
import { applyFilters, groupMyTask, hasFilters, MY_GROUPS } from "@/lib/filters";
import type { TaskStatus } from "@/lib/types";
import { act, commit, useDB, useMe } from "@/lib/store";

export default function MyTasksPage() {
  const d = useDB();
  const me = useMe();
  const code = useTaskCode();
  const toast = useToast();
  const { filters, setFilters, clear } = useFilters();
  const today = todayISO();
  const mine = d.tasks.filter((t) => t.assigneeId === me.id && t.status !== "done");
  const shown = applyFilters(mine, { ...filters, assignee: "" }, { projects: d.projects, today, weekStartsOn: d.settings.weekStartsOn });
  const archived = new Set(d.projects.filter((p) => p.status === "archived").map((p) => p.id));

  const markDone = (id: string, title: string, prev: TaskStatus) => {
    act((x, actor) => updateTask(x, id, { status: "done" }, actor));
    toast({ message: `Marked "${title}" done`, tone: "success", action: { label: "Undo", onClick: () => commit((x) => updateTask(x, id, { status: prev }, x.settings.currentUserId)) } });
  };

  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${me.name}`} />
      <FilterBar filters={filters} onChange={setFilters} onClear={clear} hide={["assignee", "status"]} />
      {mine.length === 0 ? (
        <EmptyState title="Nothing assigned to you" description="Tasks assigned to you that are not done will appear here." />
      ) : shown.length === 0 && hasFilters(filters) ? (
        <EmptyState title="No tasks match these filters" action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
      ) : (
        <div className="flex flex-col gap-6">
          {MY_GROUPS.map((g) => {
            const list = shown.filter((t) => groupMyTask(t, today, d.settings.weekStartsOn) === g.id).sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"));
            if (list.length === 0) return null;
            return (
              <Card key={g.id}>
                <CardHeader title={g.label} description={`${list.length} task${list.length === 1 ? "" : "s"}`} />
                <ul className="divide-y divide-border">
                  {list.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                      <Link href={`/tasks/${t.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline"><span className="mr-2 font-mono text-xs text-muted">{code(t)}</span>{t.title}</Link>
                      <PriorityBadge priority={t.priority} />
                      <TaskLabels task={t} />
                      <span className="text-[13px]"><DueDate date={t.dueDate} overdue={g.id === "overdue"} /></span>
                      <Button size="sm" variant="secondary" disabled={archived.has(t.projectId)} aria-label={`Mark ${code(t)} done`} onClick={() => markDone(t.id, t.title, t.status)}>Mark done</Button>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
