"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Checkbox, ConfirmDialog, EmptyState, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { AssigneeAvatar, DueDate, LabelChip, PriorityBadge, StatusBadge, STATUS_LABELS } from "@/components/tasks/badges";
import { TaskFilterBar, useTaskFilters, useUrlParams } from "@/components/tasks/TaskFilterBar";
import { useTaskModal } from "@/components/shell/AppProviders";
import { todayISO } from "@/lib/dates";
import { filterTasks, paginate, sortTasks, type SortKey } from "@/lib/filters";
import { deleteTask, updateTask } from "@/lib/mutations";
import { isLocked } from "@/lib/internal";
import { isOverdue, taskCode, userById } from "@/lib/selectors";
import { getData, useAppData, useUpdate } from "@/lib/store";
import type { Task, TaskStatus } from "@/lib/types";

const PAGE_SIZE = 20;
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" }, { key: "labels", label: "Labels" },
];
const SORT_KEYS = COLUMNS.map((c) => c.key);

export function TasksView() {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const modal = useTaskModal();
  const { filters, clear } = useTaskFilters();
  const { sp, set } = useUrlParams();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [bulkKey, setBulkKey] = useState(0); // remounts bulk selects so they return to their placeholder

  const sortParam = sp.get("sort") as SortKey;
  const sort: SortKey = SORT_KEYS.includes(sortParam) ? sortParam : "due";
  const dir = sp.get("dir") === "desc" ? "desc" : "asc";
  const today = todayISO();
  const rows = useMemo(
    () => sortTasks(data, filterTasks(data, data.tasks, filters, today, data.settings.weekStartsOn), sort, dir),
    [data, filters, today, sort, dir],
  );
  const pg = paginate(rows, Number(sp.get("page")), PAGE_SIZE);
  const ids = selected.filter((id) => data.tasks.some((t) => t.id === id));
  const pageIds = pg.items.map((t) => t.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => ids.includes(id));

  const toggleSort = (key: SortKey) => set(sort === key ? { sort: key, dir: dir === "asc" ? "desc" : "asc" } : { sort: key, dir: "asc" });
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const projectOf = (id: string) => data.projects.find((p) => p.id === data.tasks.find((t) => t.id === id)?.projectId);
  const assignees = data.users.filter((u) => ids.some((id) => projectOf(id)?.memberIds.includes(u.id)));
  /** Applies `pick(task)` as a patch to each selected task, skipping archived-project tasks and (for assignee) non-members. */
  const bulk = (pick: (t: Task) => Parameters<typeof updateTask>[2] | null) => {
    let archived = 0, members = 0;
    update((d) => ids.reduce((acc, id) => {
      const t = acc.tasks.find((x) => x.id === id);
      if (!t) return acc;
      if (isLocked(acc, t.projectId)) { archived++; return acc; }
      const patch = pick(t);
      if (!patch) return acc;
      if (patch.assigneeId && !acc.projects.find((p) => p.id === t.projectId)?.memberIds.includes(patch.assigneeId)) { members++; return acc; }
      return updateTask(acc, id, patch);
    }, d));
    setBulkKey((k) => k + 1);
    if (archived) toast({ message: `${plural(archived, "task")} in archived projects ${archived === 1 ? "was" : "were"} skipped` });
    if (members) toast({ message: `${plural(members, "task")} skipped: assignee is not a project member` });
  };
  const addLabel = (labelId: string) => bulk((t) => (t.labelIds.includes(labelId) ? null : { labelIds: [...t.labelIds, labelId] }));
  const remove = () => {
    let d = getData();
    const restores: ((x: typeof d) => typeof d)[] = [];
    for (const id of ids) { const r = deleteTask(d, id); if (r.data !== d) { d = r.data; restores.push(r.restore); } }
    const n = restores.length;
    const archived = ids.length - n;
    update(() => d);
    setSelected([]);
    setConfirm(false);
    if (archived) toast({ message: `${plural(archived, "task")} in archived projects ${archived === 1 ? "was" : "were"} skipped` });
    if (n) toast({ message: `Deleted ${plural(n, "task")}`, action: { label: "Undo", onClick: () => update((x) => restores.reduceRight((a, r) => r(a), x)) } });
  };

  return (
    <>
      <PageHeader title="Tasks" description={`${rows.length} task${rows.length === 1 ? "" : "s"}`} actions={<Button onClick={() => modal.open()}>New task</Button>} />
      <TaskFilterBar />
      {ids.length ? (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface-2 px-3 py-2">
          <span className="text-sm font-medium">{ids.length} selected</span>
          <Select key={`s${bulkKey}`} aria-label="Change status" className="w-40" defaultValue="" onChange={(e) => bulk(() => ({ status: e.target.value as TaskStatus }))}>
            <option value="" disabled>Change status</option>
            {Object.entries(STATUS_LABELS).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </Select>
          <Select key={`a${bulkKey}`} aria-label="Change assignee" className="w-40" defaultValue="" onChange={(e) => bulk(() => ({ assigneeId: e.target.value === "none" ? null : e.target.value }))}>
            <option value="" disabled>Change assignee</option>
            <option value="none">Unassigned</option>
            {assignees.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select key={`l${bulkKey}`} aria-label="Add label" className="w-36" defaultValue="" onChange={(e) => addLabel(e.target.value)}>
            <option value="" disabled>Add label</option>
            {data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState
          title="No tasks match"
          description="Try different filters, or create a new task."
          action={<div className="flex gap-2"><Button variant="secondary" onClick={clear}>Clear filters</Button><Button onClick={() => modal.open()}>New task</Button></div>}
        />
      ) : (
        <>
          <Table aria-label="Tasks">
            <thead>
              <tr>
                <Th className="w-8"><Checkbox aria-label="Select all on this page" checked={allOnPage} onChange={(e) => setSelected(e.target.checked ? [...new Set([...ids, ...pageIds])] : ids.filter((id) => !pageIds.includes(id)))} /></Th>
                {COLUMNS.map((c) => (
                  <Th key={c.key} aria-sort={sort === c.key ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 uppercase hover:text-text">
                      {c.label}<span aria-hidden>{sort === c.key ? (dir === "asc" ? "▲" : "▼") : ""}</span>
                    </button>
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pg.items.map((t) => {
                const project = data.projects.find((p) => p.id === t.projectId);
                return (
                  <tr key={t.id} className="hover:bg-surface-2">
                    <Td><Checkbox aria-label={`Select ${taskCode(data, t)}`} checked={ids.includes(t.id)} onChange={(e) => setSelected(e.target.checked ? [...ids, t.id] : ids.filter((x) => x !== t.id))} /></Td>
                    <Td className="font-mono text-xs text-muted">{taskCode(data, t)}</Td>
                    <Td><Link href={`/tasks/${t.id}`} className="font-medium hover:text-primary hover:underline">{t.title}</Link></Td>
                    <Td>{project?.name ?? "-"}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td><AssigneeAvatar user={userById(data, t.assigneeId)} /></Td>
                    <Td><DueDate due={t.dueDate} format={data.settings.dateFormat} overdue={isOverdue(t, today)} /></Td>
                    <Td><div className="flex flex-wrap gap-1">{t.labelIds.map((id) => data.labels.find((l) => l.id === id)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}</div></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted">Page {pg.page} of {pg.pages}</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={pg.page <= 1} onClick={() => set({ page: String(pg.page - 1) })}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={pg.page >= pg.pages} onClick={() => set({ page: String(pg.page + 1) })}>Next</Button>
            </div>
          </nav>
        </>
      )}
      <ConfirmDialog open={confirm} danger title="Delete tasks" message={`Delete ${ids.length} selected task${ids.length === 1 ? "" : "s"}? You can undo right after.`} confirmLabel="Delete" onConfirm={remove} onCancel={() => setConfirm(false)} />
    </>
  );
}
