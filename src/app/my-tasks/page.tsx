"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { weekRange } from "@/lib/dates";
import { applyFilters, taskCode } from "@/lib/filters";
import * as M from "@/lib/mutations";
import { groupMyTasks } from "@/lib/stats";
import { useDB } from "@/components/app/context";
import { DueText, PriorityBadge, StatusBadge } from "@/components/tasks/bits";
import { FiltersBar } from "@/components/tasks/FiltersBar";
import { useTaskFilters } from "@/components/tasks/useTaskFilters";

export default function MyTasksPage() {
  const { data, me, today, run } = useDB();
  const { filters, setFilters, clear } = useTaskFilters();
  const groups = useMemo(() => {
    const mine = data.tasks.filter((t) => t.assigneeId === me.id && t.status !== "done");
    const f = applyFilters(mine, { ...filters, assignee: "" }, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
    const sorted = f.sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"));
    return groupMyTasks(sorted, today, weekRange(today, data.settings.weekStartsOn).end);
  }, [data, me.id, filters, today]);
  const sections: Array<[string, keyof typeof groups]> = [["Overdue", "overdue"], ["Today", "today"], ["This week", "week"], ["Later", "later"], ["No date", "none"]];
  const total = Object.values(groups).reduce((a, g) => a + g.length, 0);
  return (
    <>
      <PageHeader title="My tasks" description={`Open tasks assigned to ${me.name}`} />
      <FiltersBar filters={filters} setFilters={setFilters} clear={clear} hide={["assignee"]} />
      {total === 0 ? <EmptyState title="Nothing to do" description="No open tasks match. Enjoy the quiet, or clear your filters." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} /> : (
        <div className="space-y-4">
          {sections.map(([title, key]) => groups[key].length === 0 ? null : (
            <Card key={key}>
              <CardHeader title={<span className="flex items-center gap-2">{title}<Badge tone={key === "overdue" ? "danger" : "neutral"}>{groups[key].length}</Badge></span>} />
              <ul className="divide-y divide-border">
                {groups[key].map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5">
                    <Button size="sm" variant="secondary" aria-label={`Mark ${taskCode(t, data.projects)} done`} onClick={() => run((d, c) => M.updateTask(d, t.id, { status: "done" }, c))}>✓ Done</Button>
                    <Link href={`/tasks/${t.id}`} className="min-w-40 flex-1 hover:underline"><span className="font-mono text-xs text-muted">{taskCode(t, data.projects)}</span> {t.title}</Link>
                    <StatusBadge status={t.status} /><PriorityBadge priority={t.priority} />
                    <span className="w-44 text-right text-[13px]"><DueText task={t} /></span>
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
