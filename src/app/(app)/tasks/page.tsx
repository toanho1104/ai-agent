"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Checkbox, EmptyState, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { updateTask } from "@/lib/actions";
import { filterTasks, paginate, sortTasks, type Sort, type SortKey } from "@/lib/filters";
import { mutate, useApp } from "@/components/app/AppProvider";
import { FilterBar, useUrlFilters } from "@/components/app/FilterBar";
import { DueDate, LabelChip, PriorityBadge, STATUSES, StatusBadge, UserAvatar, taskCodeOf } from "@/components/app/common";
import type { TaskStatus } from "@/lib/types";

const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" }, { key: "labels", label: "Labels" },
];

export default function TasksPage() {
  const { data, today, fmt, toast, confirm, deleteTasksUndo, openTask } = useApp();
  const { filters, setFilters, params, setParams } = useUrlFilters();
  const [selected, setSelected] = useState<string[]>([]);
  const sortKey = (params.get("sort") as SortKey | null) ?? "code";
  const sort: Sort = { key: COLUMNS.some((c) => c.key === sortKey) ? sortKey : "code", dir: params.get("dir") === "desc" ? "desc" : "asc" };
  const filtered = sortTasks(filterTasks(data.tasks, filters, { data, today, weekStartsOn: data.settings.weekStartsOn }), sort, data);
  const pg = paginate(filtered, Number(params.get("page")) || 1, 20);
  const pageIds = pg.items.map((t) => t.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const sel = selected.filter((id) => data.tasks.some((t) => t.id === id));
  const editable = sel.filter((id) => {
    const t = data.tasks.find((x) => x.id === id)!;
    return data.projects.find((p) => p.id === t.projectId)?.status === "active";
  });

  const toggleSort = (key: SortKey) =>
    setParams((p) => {
      if (sort.key === key) p.set("dir", sort.dir === "asc" ? "desc" : "asc");
      else { p.set("sort", key); p.set("dir", "asc"); }
      p.delete("page");
    });

  function bulkStatus(status: TaskStatus) {
    mutate((d, c) => editable.reduce((acc, id) => updateTask(acc, id, { status }, c), d));
    toast({ message: `Updated ${editable.length} task${editable.length === 1 ? "" : "s"}`, tone: "success" });
  }
  function bulkAssignee(userId: string) {
    let n = 0;
    mutate((d, c) => editable.reduce((acc, id) => {
      const t = acc.tasks.find((x) => x.id === id)!;
      const ok = !userId || acc.projects.find((p) => p.id === t.projectId)?.memberIds.includes(userId);
      if (!ok) return acc;
      n += 1;
      return updateTask(acc, id, { assigneeId: userId || null }, c);
    }, d));
    toast({ message: `Updated ${n} task${n === 1 ? "" : "s"}${n < editable.length ? ` (${editable.length - n} skipped: not a project member)` : ""}`, tone: "success" });
  }
  function bulkLabel(labelId: string) {
    mutate((d, c) => editable.reduce((acc, id) => {
      const t = acc.tasks.find((x) => x.id === id)!;
      return t.labelIds.includes(labelId) ? acc : updateTask(acc, id, { labelIds: [...t.labelIds, labelId] }, c);
    }, d));
    toast({ message: "Label added", tone: "success" });
  }
  async function bulkDelete() {
    if (!(await confirm({ title: "Delete tasks", message: `Delete ${editable.length} selected task${editable.length === 1 ? "" : "s"}? You can undo for a few seconds.`, confirmLabel: "Delete", danger: true }))) return;
    deleteTasksUndo(editable, () => setSelected([]));
  }

  return (
    <>
      <PageHeader title="Tasks" description={`${filtered.length} of ${data.tasks.length} tasks`} actions={<Button onClick={() => openTask()}>New task</Button>} />
      <FilterBar filters={filters} onChange={setFilters} />
      {sel.length > 0 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2" role="region" aria-label="Bulk actions">
          <Badge tone="primary">{sel.length} selected</Badge>
          <Select aria-label="Change status" className="w-36" value="" onChange={(e) => e.target.value && bulkStatus(e.target.value as TaskStatus)}>
            <option value="">Set status…</option>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </Select>
          <Select aria-label="Change assignee" className="w-40" value="" onChange={(e) => e.target.value && bulkAssignee(e.target.value === "none" ? "" : e.target.value)}>
            <option value="">Set assignee…</option>
            <option value="none">Unassigned</option>
            {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Add label" className="w-36" value="" onChange={(e) => e.target.value && bulkLabel(e.target.value)}>
            <option value="">Add label…</option>
            {data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={bulkDelete}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}
      {filtered.length === 0 ? (
        <EmptyState
          title={data.tasks.length === 0 ? "No tasks yet" : "No tasks match these filters"}
          description={data.tasks.length === 0 ? "Create your first task to get started." : "Try removing a filter or searching for something else."}
          action={data.tasks.length === 0 ? <Button onClick={() => openTask()}>New task</Button> : undefined}
        />
      ) : (
        <>
          <Table aria-label="Tasks">
            <thead>
              <tr>
                <Th className="w-10"><Checkbox aria-label="Select all on this page" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...pageIds])] : selected.filter((id) => !pageIds.includes(id)))} /></Th>
                {COLUMNS.map((c) => (
                  <Th key={c.key} aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 font-semibold uppercase tracking-wide">
                      {c.label}<span aria-hidden>{sort.key === c.key ? (sort.dir === "asc" ? "▲" : "▼") : ""}</span>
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
                    <Td><Checkbox aria-label={`Select ${taskCodeOf(data, t)}`} checked={selected.includes(t.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, t.id] : selected.filter((x) => x !== t.id))} /></Td>
                    <Td className="whitespace-nowrap font-mono text-[13px] text-muted">{taskCodeOf(data, t)}</Td>
                    <Td className="min-w-48"><Link href={`/tasks/${t.id}`} className="font-medium hover:underline">{t.title}</Link></Td>
                    <Td className="whitespace-nowrap">{project ? <Link href={`/projects/${project.id}`} className="inline-flex items-center gap-1.5 hover:underline"><span aria-hidden className="inline-block size-2 rounded-full" style={{ background: project.color }} />{project.name}</Link> : "—"}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={24} /></Td>
                    <Td className="whitespace-nowrap"><DueDate task={t} today={today} fmt={fmt} /></Td>
                    <Td><div className="flex flex-wrap gap-1">{t.labelIds.map((id) => data.labels.find((l) => l.id === id)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}</div></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between text-[13px] text-muted">
            <span>Page {pg.page} of {pg.pages}</span>
            <span className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={pg.page <= 1} onClick={() => setParams((p) => p.set("page", String(pg.page - 1)))}>Previous</Button>
              <Button size="sm" variant="secondary" disabled={pg.page >= pg.pages} onClick={() => setParams((p) => p.set("page", String(pg.page + 1)))}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </>
  );
}
