"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, Checkbox, EmptyState, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { FilterBar } from "@/components/app/FilterBar";
import { useFilters, useQueryParams } from "@/components/app/useFilters";
import { DueDate, PriorityBadge, StatusBadge, TaskLabels, UserAvatar, useTaskCode } from "@/components/app/shared";
import { useUi } from "@/components/app/UiProvider";
import { bulkAddLabel, bulkUpdate, deleteTask, restoreTask } from "@/lib/actions";
import { todayISO } from "@/lib/clock";
import { applyFilters, hasFilters, paginate, sortTasks, SORT_KEYS, type SortKey } from "@/lib/filters";
import { STATUSES, STATUS_LABEL, isOverdue } from "@/lib/selectors";
import { act, commit, useDB } from "@/lib/store";
import type { TaskStatus } from "@/lib/types";

const PAGE_SIZE = 20;
const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" }, { key: "labels", label: "Labels" },
];

export default function TasksPage() {
  const d = useDB();
  const ui = useUi();
  const toast = useToast();
  const code = useTaskCode();
  const { filters, setFilters, clear } = useFilters();
  const { params, update } = useQueryParams();
  const [selected, setSelected] = useState<string[]>([]);

  const sortParam = params.get("sort") as SortKey | null;
  const sort: SortKey | null = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : null;
  const dir = params.get("dir") === "desc" ? "desc" : "asc";
  const today = todayISO();
  const filtered = applyFilters(d.tasks, filters, { projects: d.projects, today, weekStartsOn: d.settings.weekStartsOn });
  const sorted = sort
    ? sortTasks(filtered, sort, dir, { projects: d.projects, userName: (id) => d.users.find((u) => u.id === id)?.name ?? "", labelName: (id) => d.labels.find((l) => l.id === id)?.name ?? "" })
    : filtered;
  const page = paginate(sorted, Number(params.get("page") ?? 1) || 1, PAGE_SIZE);
  const pageIds = page.items.map((t) => t.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const sel = selected.filter((id) => d.tasks.some((t) => t.id === id));
  const archivedIds = new Set(d.projects.filter((p) => p.status === "archived").map((p) => p.id));
  const editable = sel.filter((id) => !archivedIds.has(d.tasks.find((t) => t.id === id)!.projectId));

  const clickSort = (key: SortKey) => update((p) => {
    if (sort === key) p.set("dir", dir === "asc" ? "desc" : "asc");
    else { p.set("sort", key); p.set("dir", "asc"); }
    p.delete("page");
  });
  const skippedNote = (n: number) => (n ? ` (${n} skipped: archived project or non-member)` : "");

  const bulkStatus = (status: TaskStatus) => {
    act((x, actor) => bulkUpdate(x, editable, { status }, actor));
    toast({ message: `Updated ${editable.length} task${editable.length === 1 ? "" : "s"}${skippedNote(sel.length - editable.length)}`, tone: "success" });
  };
  const bulkAssignee = (value: string) => {
    const ok = editable.filter((id) => value === "" || d.projects.find((p) => p.id === d.tasks.find((t) => t.id === id)!.projectId)?.memberIds.includes(value));
    act((x, actor) => bulkUpdate(x, ok, { assigneeId: value || null }, actor));
    toast({ message: `Updated ${ok.length} task${ok.length === 1 ? "" : "s"}${skippedNote(sel.length - ok.length)}`, tone: "success" });
  };
  const bulkLabel = (labelId: string) => {
    act((x, actor) => bulkAddLabel(x, editable, labelId, actor));
    toast({ message: `Label added to ${editable.length} task${editable.length === 1 ? "" : "s"}${skippedNote(sel.length - editable.length)}`, tone: "success" });
  };
  const bulkDelete = async () => {
    if (editable.length === 0) return;
    const ok = await ui.confirm({ title: "Delete tasks", message: `Delete ${editable.length} selected task${editable.length === 1 ? "" : "s"}? You can undo this for a few seconds.`, confirmLabel: "Delete" });
    if (!ok) return;
    const removed = d.tasks.filter((t) => editable.includes(t.id));
    const comments = d.comments.filter((c) => editable.includes(c.taskId));
    act((x, actor) => editable.reduce((acc, id) => deleteTask(acc, id, actor), x));
    setSelected([]);
    toast({
      message: `Deleted ${removed.length} task${removed.length === 1 ? "" : "s"}`,
      action: { label: "Undo", onClick: () => commit((x) => removed.reduce((acc, t) => restoreTask(acc, t, comments.filter((c) => c.taskId === t.id)), x)) },
    });
  };

  return (
    <>
      <PageHeader title="Tasks" description={`${sorted.length} task${sorted.length === 1 ? "" : "s"}`} actions={<Button onClick={() => ui.newTask()}>New task</Button>} />
      <FilterBar filters={filters} onChange={(f) => { setSelected([]); setFilters(f); }} onClear={() => { setSelected([]); clear(); }} />
      {sel.length > 0 ? (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 shadow-sm">
          <span className="text-sm font-medium">{sel.length} selected</span>
          <Select aria-label="Change status" className="w-40!" value="" onChange={(e) => e.target.value && bulkStatus(e.target.value as TaskStatus)}>
            <option value="">Change status…</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Change assignee" className="w-44!" value="" onChange={(e) => e.target.value && bulkAssignee(e.target.value === "__none" ? "" : e.target.value)}>
            <option value="">Change assignee…</option>
            <option value="__none">Unassigned</option>
            {d.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Add label" className="w-36!" value="" onChange={(e) => e.target.value && bulkLabel(e.target.value)}>
            <option value="">Add label…</option>
            {d.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={bulkDelete}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}
      {sorted.length === 0 ? (
        hasFilters(filters)
          ? <EmptyState title="No tasks match these filters" description="Try changing or clearing a filter." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
          : <EmptyState title="No tasks yet" description="Create your first task." action={<Button onClick={() => ui.newTask()}>New task</Button>} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th className="w-10!"><Checkbox aria-label="Select all on this page" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...pageIds])] : selected.filter((id) => !pageIds.includes(id)))} /></Th>
                {COLUMNS.map((c) => (
                  <Th key={c.key} aria-sort={sort === c.key ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => clickSort(c.key)} className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-text">
                      {c.label}<span aria-hidden>{sort === c.key ? (dir === "asc" ? "▲" : "▼") : ""}</span>
                    </button>
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.items.map((t) => {
                const p = d.projects.find((x) => x.id === t.projectId);
                return (
                  <tr key={t.id} className="hover:bg-surface-2">
                    <Td><Checkbox aria-label={`Select ${code(t)}`} checked={selected.includes(t.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, t.id] : selected.filter((x) => x !== t.id))} /></Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{code(t)}</Td>
                    <Td className="min-w-48 font-medium"><Link href={`/tasks/${t.id}`} className="hover:underline">{t.title}</Link></Td>
                    <Td className="whitespace-nowrap">{p?.name}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td>{t.assigneeId ? <span className="flex items-center gap-2 whitespace-nowrap"><UserAvatar user={d.users.find((u) => u.id === t.assigneeId)} size={22} />{d.users.find((u) => u.id === t.assigneeId)?.name}</span> : <span className="text-muted">Unassigned</span>}</Td>
                    <Td className="whitespace-nowrap"><DueDate date={t.dueDate} overdue={isOverdue(t, today)} /></Td>
                    <Td><div className="flex flex-wrap gap-1"><TaskLabels task={t} /></div></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between text-[13px] text-muted">
            <span>Page {page.page} of {page.pages} · showing {page.items.length} of {sorted.length}</span>
            <span className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page.page <= 1} onClick={() => update((p) => p.set("page", String(page.page - 1)))}>Previous</Button>
              <Button size="sm" variant="secondary" disabled={page.page >= page.pages} onClick={() => update((p) => p.set("page", String(page.page + 1)))}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </>
  );
}
