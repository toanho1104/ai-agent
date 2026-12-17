"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, Checkbox, EmptyState, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { FilterBar, useTaskFilters } from "@/components/app/filters";
import { useUi } from "@/components/app/ui-context";
import { DueDate, LabelChip, PriorityBadge, ProjectChip, StatusBadge, UserAvatar } from "@/components/app/common";
import { filterTasks, paginate, SORT_KEYS, sortTasks, STATUS_LABEL, STATUSES, type SortDir, type SortKey } from "@/lib/filters";
import { taskCode } from "@/lib/ops";
import type { TaskStatus } from "@/lib/types";

const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" },
];

export default function TasksPage() {
  const { data, actions, today } = useApp();
  const { openTaskForm, confirm } = useUi();
  const fs = useTaskFilters();
  const { filters, params, setParams } = fs;
  const sortParam = params.get("sort") as SortKey | null;
  const sort: SortKey = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : "code";
  const dir: SortDir = params.get("dir") === "desc" ? "desc" : "asc";
  const page = Number(params.get("page")) || 1;
  const [selected, setSelected] = useState<string[]>([]);

  const rows = useMemo(() => {
    const f = filterTasks(data.tasks, filters, { today, weekStartsOn: data.settings.weekStartsOn, projects: data.projects });
    return sortTasks(f, sort, dir, { projects: data.projects, users: data.users });
  }, [data, filters, sort, dir, today]);
  const pg = paginate(rows, page, 20);
  const pageIds = pg.items.map((t) => t.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const archivedIds = new Set(data.projects.filter((p) => p.status === "archived").map((p) => p.id));
  const editable = selected.filter((id) => { const t = data.tasks.find((x) => x.id === id); return t && !archivedIds.has(t.projectId); });

  const toggleSort = (key: SortKey) => setParams((p) => {
    p.delete("page");
    if (sort === key) p.set("dir", dir === "asc" ? "desc" : "asc"); else { p.set("sort", key); p.set("dir", "asc"); }
    p.set("sort", key);
  });
  const toggleAll = () => setSelected((s) => (allOnPage ? s.filter((id) => !pageIds.includes(id)) : [...new Set([...s, ...pageIds])]));
  const done = () => setSelected([]);

  const bulkDelete = async () => {
    if (await confirm({ title: "Delete tasks", message: `Delete ${editable.length} selected task${editable.length === 1 ? "" : "s"}? You can undo for a few seconds.`, confirmLabel: "Delete" })) {
      actions.bulkDelete(editable);
      done();
    }
  };

  return (
    <>
      <PageHeader title="Tasks" description={`${rows.length} task${rows.length === 1 ? "" : "s"}`} actions={<Button onClick={() => openTaskForm()}>New task</Button>} />
      <FilterBar filterState={fs} />
      {selected.length > 0 ? (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3 shadow-sm">
          <span className="text-[13px] font-medium">{selected.length} selected</span>
          <Select aria-label="Change status" className="w-40" value="" onChange={(e) => { if (e.target.value) { actions.bulkUpdate(editable, { status: e.target.value as TaskStatus }); done(); } }}>
            <option value="">Change status…</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Change assignee" className="w-44" value="" onChange={(e) => { if (e.target.value) { actions.bulkUpdate(editable, { assigneeId: e.target.value === "none" ? null : e.target.value }); done(); } }}>
            <option value="">Change assignee…</option>
            <option value="none">Unassigned</option>
            {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Add label" className="w-36" value="" onChange={(e) => { if (e.target.value) { actions.bulkAddLabel(editable, e.target.value); done(); } }}>
            <option value="">Add label…</option>
            {data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={bulkDelete}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={done}>Clear selection</Button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        fs.active ? (
          <EmptyState title="No tasks match these filters" description="Try removing a filter to see more tasks." action={<Button variant="secondary" onClick={fs.clear}>Clear filters</Button>} />
        ) : (
          <EmptyState title="No tasks yet" description="Create your first task to get started." action={<Button onClick={() => openTaskForm()}>New task</Button>} />
        )
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th className="w-10"><Checkbox aria-label="Select all tasks on this page" checked={allOnPage} onChange={toggleAll} /></Th>
                {COLUMNS.map((c) => (
                  <Th key={c.key} aria-sort={sort === c.key ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 uppercase hover:text-text">
                      {c.label}<span aria-hidden>{sort === c.key ? (dir === "asc" ? "▲" : "▼") : ""}</span>
                    </button>
                  </Th>
                ))}
                <Th>Labels</Th>
              </tr>
            </thead>
            <tbody>
              {pg.items.map((t) => (
                <tr key={t.id} className="hover:bg-surface-2">
                  <Td><Checkbox aria-label={`Select ${taskCode(data, t)}`} checked={selected.includes(t.id)} onChange={() => setSelected((s) => (s.includes(t.id) ? s.filter((x) => x !== t.id) : [...s, t.id]))} /></Td>
                  <Td className="whitespace-nowrap font-mono text-xs"><Link href={`/tasks/${t.id}`} className="hover:underline">{taskCode(data, t)}</Link></Td>
                  <Td className="min-w-48 font-medium"><Link href={`/tasks/${t.id}`} className="hover:underline">{t.title}</Link></Td>
                  <Td><ProjectChip project={data.projects.find((p) => p.id === t.projectId)} /></Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td><PriorityBadge priority={t.priority} /></Td>
                  <Td>{t.assigneeId ? <span className="inline-flex items-center gap-2"><UserAvatar user={data.users.find((u) => u.id === t.assigneeId)} size={22} />{data.users.find((u) => u.id === t.assigneeId)?.name}</span> : <span className="text-muted">Unassigned</span>}</Td>
                  <Td><DueDate task={t} /></Td>
                  <Td><span className="flex flex-wrap gap-1">{data.labels.filter((l) => t.labelIds.includes(l.id)).map((l) => <LabelChip key={l.id} label={l} />)}</span></Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-[13px] text-muted">
            <span>Page {pg.page} of {pg.pageCount} · {pg.total} tasks</span>
            <span className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={pg.page <= 1} onClick={() => setParams((p) => p.set("page", String(pg.page - 1)))}>Previous</Button>
              <Button size="sm" variant="secondary" disabled={pg.page >= pg.pageCount} onClick={() => setParams((p) => p.set("page", String(pg.page + 1)))}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </>
  );
}
