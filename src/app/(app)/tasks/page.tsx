"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, Checkbox, EmptyState, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { useApp, useConfirm, useUi } from "@/components/AppContext";
import { FilterBar, useTaskFilters } from "@/components/FilterBar";
import { AssigneeAvatar, DueDate, LabelChip, PriorityBadge, StatusBadge } from "@/components/TaskBits";
import { filterTasks, hasFilters, paginate, sortTasks, type SortKey, type SortState } from "@/lib/filters";
import { STATUS_LABEL, STATUS_ORDER, bulkAddLabel, bulkDelete, bulkUpdate, restoreTask } from "@/lib/ops";
import type { TaskStatus } from "@/lib/types";

const PAGE_SIZE = 20;
const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: "code", label: "Code" }, { key: "title", label: "Title" }, { key: "project", label: "Project" }, { key: "status", label: "Status" },
  { key: "priority", label: "Priority" }, { key: "assignee", label: "Assignee" }, { key: "due", label: "Due" }, { key: "labels", label: "Labels" },
];
const KEYS = COLUMNS.map((c) => c.key);

export default function TasksPage() {
  const app = useApp();
  const { data } = app;
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const confirm = useConfirm();
  const { openTaskForm } = useUi();
  const [filters, setFilters, clearFilters] = useTaskFilters();
  const [selected, setSelected] = useState<string[]>([]);

  const sortParam = params.get("sort") as SortKey | null;
  const sort: SortState = { key: sortParam && KEYS.includes(sortParam) ? sortParam : "code", dir: params.get("dir") === "desc" ? "desc" : "asc" };
  const pageParam = Number(params.get("page")) || 1;

  const rows = useMemo(() => {
    const filtered = filterTasks(data.tasks, filters, { today: app.today, weekStartsOn: app.weekStartsOn, codeOf: app.code });
    return sortTasks(filtered, sort, {
      codeOf: app.code,
      projectName: (t) => app.projects.get(t.projectId)?.key ?? "",
      assigneeName: (t) => (t.assigneeId ? app.users.get(t.assigneeId)?.name ?? "" : "~"),
      labelNames: (t) => t.labelIds.map((l) => app.labels.get(l)?.name ?? "").join(","),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, filters, sort.key, sort.dir]);
  const page = paginate(rows, pageParam, PAGE_SIZE);
  const pageIds = page.items.map((t) => t.id);
  const allSelected = pageIds.length > 0 && pageIds.every((i) => selected.includes(i));
  const sel = selected.filter((id) => data.tasks.some((t) => t.id === id));

  function setParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) { if (v === null) next.delete(k); else next.set(k, v); }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }
  const toggleSort = (key: SortKey) => setParams({ sort: key, dir: sort.key === key && sort.dir === "asc" ? "desc" : "asc", page: null });

  async function removeSelected() {
    const ok = await confirm({ title: "Delete tasks", message: `Delete ${sel.length} task${sel.length === 1 ? "" : "s"}? You can undo right after.`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    let removedAll: ReturnType<typeof bulkDelete>["removed"] = [];
    app.act((d, actor) => { const r = bulkDelete(d, sel, actor); removedAll = r.removed; return r.data; });
    setSelected([]);
    toast({ message: `${removedAll.length} task${removedAll.length === 1 ? "" : "s"} deleted`, action: { label: "Undo", onClick: () => app.update((d) => removedAll.reduce(restoreTask, d)) } });
  }

  return (
    <>
      <PageHeader title="Tasks" description={`${rows.length} task${rows.length === 1 ? "" : "s"}`} actions={<Button onClick={() => openTaskForm()}>New task</Button>} />
      <FilterBar filters={filters} onChange={(p) => { setSelected([]); setFilters(p); }} onClear={clearFilters} />
      {sel.length > 0 ? (
        <div role="region" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 shadow-sm">
          <span className="text-sm font-medium">{sel.length} selected</span>
          <Select aria-label="Change status" value="" onChange={(e) => { if (e.target.value) app.act((d, a) => bulkUpdate(d, sel, { status: e.target.value as TaskStatus }, a)); }} className="w-40">
            <option value="">Change status…</option>{STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Change assignee" value="" onChange={(e) => { if (e.target.value) app.act((d, a) => bulkUpdate(d, sel, { assigneeId: e.target.value === "none" ? null : e.target.value }, a)); }} className="w-40">
            <option value="">Change assignee…</option><option value="none">Unassigned</option>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Add label" value="" onChange={(e) => { if (e.target.value) app.act((d, a) => bulkAddLabel(d, sel, e.target.value, a)); }} className="w-36">
            <option value="">Add label…</option>{data.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={removeSelected}>Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        hasFilters(filters)
          ? <EmptyState title="No tasks match your filters" description="Try changing or clearing the filters." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />
          : <EmptyState title="No tasks yet" description="Create your first task." action={<Button onClick={() => openTaskForm()}>New task</Button>} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th className="w-10"><Checkbox aria-label="Select all tasks on this page" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...pageIds])] : selected.filter((i) => !pageIds.includes(i)))} /></Th>
                {COLUMNS.map((c) => (
                  <Th key={c.key} aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 uppercase hover:text-text">{c.label}<span aria-hidden>{sort.key === c.key ? (sort.dir === "asc" ? "▲" : "▼") : ""}</span></button>
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.items.map((t) => {
                const p = app.projects.get(t.projectId);
                return (
                  <tr key={t.id} className="hover:bg-surface-2">
                    <Td><Checkbox aria-label={`Select ${app.code(t)}`} checked={selected.includes(t.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, t.id] : selected.filter((i) => i !== t.id))} /></Td>
                    <Td className="whitespace-nowrap font-mono text-xs">{app.code(t)}</Td>
                    <Td><Link href={`/tasks/${t.id}`} className="font-medium hover:underline">{t.title}</Link></Td>
                    <Td className="whitespace-nowrap">{p ? <Link href={`/projects/${p.id}`} className="text-muted hover:underline">{p.name}</Link> : ""}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td><AssigneeAvatar userId={t.assigneeId} /></Td>
                    <Td className="whitespace-nowrap"><DueDate task={t} /></Td>
                    <Td><div className="flex flex-wrap gap-1">{t.labelIds.map((l) => app.labels.get(l)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}</div></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between text-[13px] text-muted">
            <span>Showing {(page.page - 1) * PAGE_SIZE + 1}–{(page.page - 1) * PAGE_SIZE + page.items.length} of {rows.length}</span>
            <span className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page.page <= 1} onClick={() => setParams({ page: String(page.page - 1) })}>Previous</Button>
              <span>Page {page.page} of {page.pages}</span>
              <Button variant="secondary" size="sm" disabled={page.page >= page.pages} onClick={() => setParams({ page: String(page.page + 1) })}>Next</Button>
            </span>
          </nav>
        </>
      )}
    </>
  );
}
