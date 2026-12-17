"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, Checkbox, EmptyState, Select, Table, Td, Th, useToast } from "@/components/ui";
import { applyFilters, paginate, sortTasks, taskCode, STATUSES, STATUS_LABEL, type Sort, type SortKey } from "@/lib/filters";
import * as M from "@/lib/mutations";
import type { TaskStatus } from "@/lib/types";
import { useDB, useDeleteActions, useUI } from "@/components/app/context";
import { DueText, LabelChip, PriorityBadge, StatusBadge, UserAvatar } from "./bits";
import { FiltersBar } from "./FiltersBar";
import { useTaskFilters } from "./useTaskFilters";

const COLS: Array<{ key: SortKey; label: string }> = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" },
];

export function TasksTable() {
  const { data, today, run } = useDB();
  const ui = useUI();
  const toast = useToast();
  const { deleteTask } = useDeleteActions();
  const { filters, setFilters, clear, params, update } = useTaskFilters();
  const [selected, setSelected] = useState<string[]>([]);

  const sortKey = (params.get("sort") as SortKey) || "code";
  const sort: Sort = { key: COLS.some((c) => c.key === sortKey) ? sortKey : "code", dir: params.get("dir") === "desc" ? "desc" : "asc" };
  const rows = useMemo(() => {
    const f = applyFilters(data.tasks, filters, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
    return sortTasks(f, sort, { projects: data.projects, users: data.users });
  }, [data, filters, today, sort.key, sort.dir]); // eslint-disable-line react-hooks/exhaustive-deps
  const page = paginate(rows, Number(params.get("page")) || 1);
  const pageIds = page.items.map((t) => t.id);
  const sel = selected.filter((id) => data.tasks.some((t) => t.id === id));
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => sel.includes(id));

  const toggleSort = (key: SortKey) => update(filters, { sort: key, dir: sort.key === key && sort.dir === "asc" ? "desc" : "asc", page: null });
  const bulk = (fn: (d: Parameters<Parameters<typeof run>[0]>[0], c: Parameters<Parameters<typeof run>[0]>[1], id: string) => ReturnType<Parameters<typeof run>[0]>) => run((d, c) => sel.reduce((acc, id) => fn(acc, c, id), d));
  const writable = (id: string) => { const t = data.tasks.find((x) => x.id === id); return data.projects.find((p) => p.id === t?.projectId)?.status === "active"; };

  return (
    <div>
      <FiltersBar filters={filters} setFilters={setFilters} clear={clear} />
      {sel.length > 0 ? (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-2">
          <span className="text-[13px] font-medium">{sel.length} selected</span>
          <Select aria-label="Change status" value="" className="w-40" onChange={(e) => { const s = e.target.value as TaskStatus; if (s) { bulk((d, c, id) => (writable(id) ? M.updateTask(d, id, { status: s }, c) : d)); toast({ message: `Status set to ${STATUS_LABEL[s]}`, tone: "success" }); } }}>
            <option value="">Change status…</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Change assignee" value="" className="w-44" onChange={(e) => { const a = e.target.value; if (a) { bulk((d, c, id) => { const t = d.tasks.find((x) => x.id === id)!; const next = a === "none" ? null : a; const ok = next === null || d.projects.find((p) => p.id === t.projectId)?.memberIds.includes(next); return ok && writable(id) ? M.updateTask(d, id, { assigneeId: next }, c) : d; }); toast({ message: "Assignee updated (non-members skipped)", tone: "success" }); } }}>
            <option value="">Change assignee…</option><option value="none">Unassigned</option>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Add label" value="" className="w-36" onChange={(e) => { const l = e.target.value; if (l) { bulk((d, c, id) => { const t = d.tasks.find((x) => x.id === id)!; return t.labelIds.includes(l) || !writable(id) ? d : M.updateTask(d, id, { labelIds: [...t.labelIds, l] }, c); }); toast({ message: "Label added", tone: "success" }); } }}>
            <option value="">Add label…</option>{data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={async () => {
            if (await ui.confirm({ title: "Delete tasks", message: `Delete ${sel.length} selected task${sel.length === 1 ? "" : "s"}? Their comments are deleted too.`, confirmLabel: "Delete", danger: true })) {
              const ids = [...sel];
              ids.forEach((id) => deleteTask(id, `${ids.length} task${ids.length === 1 ? "" : "s"} deleted`));
              setSelected([]);
            }
          }}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title="No tasks match" description={data.tasks.length === 0 ? "Create your first task." : "No tasks match these filters."} action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
      ) : (
        <>
          <Table aria-label="Tasks">
            <thead>
              <tr>
                <Th className="w-8"><Checkbox aria-label="Select all on this page" checked={allOnPage} onChange={(e) => setSelected(e.target.checked ? Array.from(new Set([...sel, ...pageIds])) : sel.filter((id) => !pageIds.includes(id)))} /></Th>
                {COLS.map((c) => (
                  <Th key={c.key} aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 uppercase hover:text-text">{c.label}{sort.key === c.key ? <span aria-hidden>{sort.dir === "asc" ? "▲" : "▼"}</span> : null}</button>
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
                    <Td><Checkbox aria-label={`Select ${taskCode(t, data.projects)}`} checked={sel.includes(t.id)} onChange={(e) => setSelected(e.target.checked ? [...sel, t.id] : sel.filter((x) => x !== t.id))} /></Td>
                    <Td className="whitespace-nowrap font-mono text-xs"><Link href={`/tasks/${t.id}`} className="hover:underline">{taskCode(t, data.projects)}</Link></Td>
                    <Td className="min-w-48 font-medium"><Link href={`/tasks/${t.id}`} className="hover:underline">{t.title}</Link></Td>
                    <Td className="whitespace-nowrap">{p ? <Link href={`/projects/${p.id}`} className="inline-flex items-center gap-1.5 hover:underline"><span aria-hidden className="size-2 rounded-full" style={{ background: p.color }} />{p.name}</Link> : "—"}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td><span className="inline-flex items-center gap-1.5"><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} /><span className="hidden lg:inline">{data.users.find((u) => u.id === t.assigneeId)?.name ?? <span className="text-muted">Unassigned</span>}</span></span></Td>
                    <Td className="whitespace-nowrap"><DueText task={t} /></Td>
                    <Td><span className="flex flex-wrap gap-1">{t.labelIds.map((id) => data.labels.find((l) => l.id === id)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}</span></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between text-[13px] text-muted">
            <span>{rows.length} task{rows.length === 1 ? "" : "s"} · Page {page.page} of {page.pages}</span>
            <span className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page.page <= 1} onClick={() => update(filters, { page: String(page.page - 1) })}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page.page >= page.pages} onClick={() => update(filters, { page: String(page.page + 1) })}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </div>
  );
}
