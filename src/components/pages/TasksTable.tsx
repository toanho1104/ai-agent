"use client";
import Link from "next/link";
import { useState } from "react";
import { useData, useMutate, useToday } from "@/components/app/AppProvider";
import { FilterBar } from "@/components/app/FilterBar";
import { DueDate, LabelChip, PriorityBadge, StatusBadge, UserAvatar, useTaskCode } from "@/components/app/TaskBits";
import { useTaskModal } from "@/components/app/TaskModal";
import { useTaskFilters } from "@/components/app/useTaskFilters";
import { useDeleteOps } from "@/components/app/useOps";
import { Button, Checkbox, ColorDot, EmptyState, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { bulkAddLabel, bulkUpdate, updateTask } from "@/lib/actions";
import { STATUSES, STATUS_LABEL } from "@/lib/constants";
import { applyFilters, countActiveFilters, paginate, SORT_KEYS, sortTasks, type SortDir, type SortKey } from "@/lib/filters";
import type { TaskStatus } from "@/lib/types";

export const PAGE_SIZE = 20;
const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" },
];

export function TasksTable() {
  const data = useData();
  const today = useToday();
  const mutate = useMutate();
  const toast = useToast();
  const code = useTaskCode();
  const { openNew } = useTaskModal();
  const { removeTasks } = useDeleteOps();
  const { filters, setFilters, clear, setParam, params } = useTaskFilters();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const sortParam = params.get("sort");
  const sort: SortKey = SORT_KEYS.includes(sortParam as SortKey) ? (sortParam as SortKey) : "code";
  const dir: SortDir = params.get("dir") === "desc" ? "desc" : "asc";
  const filtered = applyFilters(data.tasks, filters, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
  const sorted = sortTasks(filtered, sort, dir, data);
  const page = paginate(sorted, Number(params.get("page")) || 1, PAGE_SIZE);
  const pageIds = page.items.map((t) => t.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const chosen = [...selected].filter((id) => data.tasks.some((t) => t.id === id));

  function toggleSort(k: SortKey) {
    if (k === sort) setParam("dir", dir === "asc" ? "desc" : null);
    else { setParam("sort", k === "code" ? null : k); setParam("dir", null); }
  }
  const toggle = (id: string, on: boolean) => setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });

  function bulkStatus(status: TaskStatus) {
    mutate((d, c) => bulkUpdate(d, chosen, { status }, c));
    toast({ message: `Updated ${chosen.length} task${chosen.length === 1 ? "" : "s"}`, tone: "success" });
  }
  function bulkAssignee(userId: string) {
    let skipped = 0;
    mutate((d, c) => {
      let next = d;
      for (const id of chosen) {
        const t = next.tasks.find((x) => x.id === id);
        const p = next.projects.find((x) => x.id === t?.projectId);
        if (userId !== "none" && !p?.memberIds.includes(userId)) { skipped++; continue; }
        next = updateTask(next, id, { assigneeId: userId === "none" ? null : userId }, c).data;
      }
      return { data: next };
    });
    toast({ message: skipped ? `Assigned ${chosen.length - skipped}; ${skipped} skipped (assignee is not a project member)` : "Assignee updated", tone: skipped ? "neutral" : "success" });
  }
  function bulkLabel(labelId: string) {
    mutate((d, c) => bulkAddLabel(d, chosen, labelId, c));
    toast({ message: "Label added", tone: "success" });
  }
  async function bulkRemove() {
    if (await removeTasks(chosen)) setSelected(new Set());
  }

  return (
    <>
      <PageHeader title="Tasks" description={`${filtered.length} of ${data.tasks.length} tasks`} actions={<Button onClick={() => openNew()}>New task</Button>} />
      <FilterBar filters={filters} onChange={setFilters} onClear={clear} />
      {chosen.length > 0 ? (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3 shadow-sm">
          <span className="text-sm font-medium">{chosen.length} selected</span>
          <Select aria-label="Change status" className="w-36" value="" onChange={(e) => e.target.value && bulkStatus(e.target.value as TaskStatus)}>
            <option value="">Set status…</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Change assignee" className="w-40" value="" onChange={(e) => e.target.value && bulkAssignee(e.target.value)}>
            <option value="">Set assignee…</option><option value="none">Unassigned</option>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Add label" className="w-36" value="" onChange={(e) => e.target.value && bulkLabel(e.target.value)}>
            <option value="">Add label…</option>{data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={bulkRemove}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Clear selection</Button>
        </div>
      ) : null}
      {sorted.length === 0 ? (
        <EmptyState title={countActiveFilters(filters) ? "No tasks match these filters" : "No tasks yet"} description={countActiveFilters(filters) ? "Try removing a filter." : "Create your first task."} action={countActiveFilters(filters) ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : <Button onClick={() => openNew()}>New task</Button>} />
      ) : (
        <>
          <Table aria-label="Tasks">
            <thead>
              <tr>
                <Th className="w-10"><Checkbox aria-label="Select all on this page" checked={allOnPage} onChange={(e) => setSelected((s) => { const n = new Set(s); for (const id of pageIds) { if (e.target.checked) n.add(id); else n.delete(id); } return n; })} /></Th>
                {COLUMNS.map((c) => (
                  <Th key={c.key} aria-sort={sort === c.key ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 uppercase hover:text-text">{c.label}<span aria-hidden>{sort === c.key ? (dir === "asc" ? "▲" : "▼") : ""}</span></button>
                  </Th>
                ))}
                <Th>Labels</Th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((t) => {
                const p = data.projects.find((x) => x.id === t.projectId);
                return (
                  <tr key={t.id} className="hover:bg-surface-2">
                    <Td><Checkbox aria-label={`Select ${code(t)}`} checked={selected.has(t.id)} onChange={(e) => toggle(t.id, e.target.checked)} /></Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{code(t)}</Td>
                    <Td className="min-w-48 font-medium"><Link href={`/tasks/${t.id}`} className="hover:underline">{t.title}</Link></Td>
                    <Td className="whitespace-nowrap">{p ? <span className="inline-flex items-center gap-1.5"><ColorDot color={p.color} />{p.name}</span> : "–"}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} /></Td>
                    <Td className="whitespace-nowrap"><DueDate task={t} /></Td>
                    <Td><div className="flex flex-wrap gap-1">{t.labelIds.map((l) => data.labels.find((x) => x.id === l)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}</div></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-[13px] text-muted">
            <span>{(page.page - 1) * PAGE_SIZE + 1}–{Math.min(page.page * PAGE_SIZE, page.total)} of {page.total}</span>
            <span className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page.page <= 1} onClick={() => setParam("page", page.page - 1 > 1 ? String(page.page - 1) : null)}>Previous</Button>
              <span aria-live="polite">Page {page.page} of {page.pageCount}</span>
              <Button variant="secondary" size="sm" disabled={page.page >= page.pageCount} onClick={() => setParam("page", String(page.page + 1))}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </>
  );
}
