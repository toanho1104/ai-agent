"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DueDate, LabelChip, PriorityBadge, StatusBadge, UserAvatar, useCode } from "@/components/app/bits";
import { useApp, useTaskForm } from "@/components/app/context";
import { FilterBar, useFilters } from "@/components/app/FilterBar";
import { Button, Checkbox, EmptyState, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import * as A from "@/lib/actions";
import { applyFilters, hasFilters, EMPTY_FILTERS, sortTasks, type SortKey } from "@/lib/filters";
import { PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/labels";
import type { TaskStatus } from "@/lib/types";

const PAGE = 20;
const COLS: Array<[SortKey, string]> = [["code", "Code"], ["title", "Title"], ["project", "Project"], ["status", "Status"], ["priority", "Priority"], ["assignee", "Assignee"], ["due", "Due"], ["labels", "Labels"]];

export default function TasksPage() {
  const { data, today, run, confirm, toast } = useApp();
  const { filters, setFilters, params, replaceParams } = useFilters();
  const openTask = useTaskForm();
  const code = useCode();
  const [selected, setSelected] = useState<string[]>([]);
  const sortParam = params.get("sort") as SortKey | null;
  const sort: SortKey = COLS.some(([k]) => k === sortParam) ? sortParam! : "code";
  const dir = params.get("dir") === "desc" ? "desc" : "asc";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const rows = useMemo(
    () => sortTasks(applyFilters(data.tasks, filters, { projects: data.projects, today, weekStartsOn: data.settings.weekStartsOn }), sort, dir, data),
    [data, filters, today, sort, dir],
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const visible = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const setParam = (k: string, v: string | null) => { const p = new URLSearchParams(params.toString()); if (v) p.set(k, v); else p.delete(k); replaceParams(p); };
  const clickSort = (k: SortKey) => {
    const p = new URLSearchParams(params.toString());
    p.set("sort", k); p.set("dir", k === sort && dir === "asc" ? "desc" : "asc"); p.delete("page");
    replaceParams(p);
  };
  const sel = selected.filter((id) => data.tasks.some((t) => t.id === id));
  const allOnPage = visible.length > 0 && visible.every((t) => sel.includes(t.id));
  const bulk = (patch: (t: { id: string }) => Parameters<typeof A.updateTask>[2], msg: string) => {
    run((d, c) => sel.reduce((acc, id) => A.updateTask(acc, id, patch({ id }), c), d));
    toast({ message: `${msg} (${sel.length} tasks)`, tone: "success" });
  };
  const bulkDelete = async () => {
    if (!(await confirm({ title: "Delete tasks", message: `Delete ${sel.length} selected task${sel.length === 1 ? "" : "s"}? This cannot be undone.`, confirmLabel: "Delete" }))) return;
    run((d, c) => sel.reduce((acc, id) => A.deleteTask(acc, id, c).data, d));
    setSelected([]);
    toast({ message: `Deleted ${sel.length} tasks` });
  };
  const noEdit = (id: string) => data.projects.find((p) => p.id === data.tasks.find((t) => t.id === id)?.projectId)?.status === "archived";
  const editable = sel.filter((id) => !noEdit(id));

  return (
    <>
      <PageHeader title="Tasks" description={`${rows.length} task${rows.length === 1 ? "" : "s"}`} actions={<Button onClick={() => openTask()}>New task</Button>} />
      <FilterBar filters={filters} setFilters={setFilters} />
      {sel.length ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-2" role="toolbar" aria-label="Bulk actions">
          <span className="px-2 text-[13px] font-medium">{sel.length} selected</span>
          <Select aria-label="Bulk set status" className="h-8 w-36" value="" onChange={(e) => { const s = e.target.value as TaskStatus; if (s) { const ids = editable; run((d, c) => ids.reduce((a, id) => A.updateTask(a, id, { status: s }, c), d)); toast({ message: `Status set for ${ids.length} tasks`, tone: "success" }); } }}>
            <option value="">Set status…</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Bulk set assignee" className="h-8 w-40" value="" onChange={(e) => { const v = e.target.value; if (!v) return; const a = v === "none" ? null : v; const ids = editable.filter((id) => { const t = data.tasks.find((x) => x.id === id)!; return !a || data.projects.find((p) => p.id === t.projectId)?.memberIds.includes(a); }); run((d, c) => ids.reduce((acc, id) => A.updateTask(acc, id, { assigneeId: a }, c), d)); toast({ message: `Assignee set for ${ids.length} of ${editable.length} tasks (non-members skipped)`, tone: "success" }); }}>
            <option value="">Set assignee…</option><option value="none">Unassigned</option>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Bulk add label" className="h-8 w-36" value="" onChange={(e) => { const l = e.target.value; if (l) { const ids = editable; run((d, c) => ids.reduce((acc, id) => { const t = acc.tasks.find((x) => x.id === id)!; return t.labelIds.includes(l) ? acc : A.updateTask(acc, id, { labelIds: [...t.labelIds, l] }, c); }, d)); toast({ message: `Label added to ${ids.length} tasks`, tone: "success" }); } }}>
            <option value="">Add label…</option>{data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={bulkDelete}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        hasFilters(filters)
          ? <EmptyState title="No tasks match these filters" action={<Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>} />
          : <EmptyState title="No tasks yet" action={<Button onClick={() => openTask()}>New task</Button>} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th className="w-8"><Checkbox aria-label="Select all on this page" checked={allOnPage} onChange={(e) => setSelected(e.target.checked ? [...new Set([...sel, ...visible.map((t) => t.id)])] : sel.filter((id) => !visible.some((t) => t.id === id)))} /></Th>
                {COLS.map(([k, label]) => (
                  <Th key={k} aria-sort={sort === k ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => clickSort(k)} className="inline-flex items-center gap-1 uppercase hover:text-text">{label}<span aria-hidden>{sort === k ? (dir === "asc" ? "▲" : "▼") : ""}</span></button>
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => (
                <tr key={t.id} className="hover:bg-surface-2">
                  <Td><Checkbox aria-label={`Select ${code(t)}`} checked={sel.includes(t.id)} onChange={(e) => setSelected(e.target.checked ? [...sel, t.id] : sel.filter((x) => x !== t.id))} /></Td>
                  <Td className="font-mono text-xs">{code(t)}</Td>
                  <Td><Link href={`/tasks/${t.id}`} className="font-medium hover:underline">{t.title}</Link></Td>
                  <Td className="text-muted">{data.projects.find((p) => p.id === t.projectId)?.name}</Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td><span className="sr-only">{PRIORITY_LABEL[t.priority]}</span><PriorityBadge priority={t.priority} /></Td>
                  <Td><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} /></Td>
                  <Td className="whitespace-nowrap"><DueDate task={t} /></Td>
                  <Td><div className="flex flex-wrap gap-1">{t.labelIds.map((id) => { const l = data.labels.find((x) => x.id === id); return l ? <LabelChip key={id} label={l} /> : null; })}</div></Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between text-[13px] text-muted">
            <span>Showing {(cur - 1) * PAGE + 1}–{Math.min(cur * PAGE, rows.length)} of {rows.length}</span>
            <span className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={cur <= 1} onClick={() => setParam("page", cur - 1 > 1 ? String(cur - 1) : null)}>Previous</Button>
              <span>Page {cur} of {pages}</span>
              <Button variant="secondary" size="sm" disabled={cur >= pages} onClick={() => setParam("page", String(cur + 1))}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </>
  );
}
