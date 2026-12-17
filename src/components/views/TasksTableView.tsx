"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LabelChip, PriorityBadge, StatusBadge, TaskCode, UserAvatar, DueDate, STATUSES, STATUS_LABEL } from "@/components/task/shared";
import { TaskFilterBar } from "@/components/task/TaskFilterBar";
import { useTaskFilters } from "@/components/task/useTaskFilters";
import { Button, Checkbox, EmptyState, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { useUI } from "@/components/ui-state";
import { filterTasks, hasActiveFilters, paginate, sortTasks, type SortKey } from "@/lib/filters";
import type { Task, TaskStatus } from "@/lib/types";
import { nextSort } from "@/lib/views";
import { useActions } from "@/store/actions";
import { useFmt, useLoaded, useTaskLookup } from "@/store/hooks";

export const PAGE_SIZE = 20;
const SORT_KEYS: SortKey[] = ["code", "title", "project", "status", "priority", "assignee", "due"];
const COLUMNS: Array<{ key: SortKey | null; label: string }> = [
  { key: "code", label: "Code" },
  { key: "title", label: "Title" },
  { key: "project", label: "Project" },
  { key: "status", label: "Status" },
  { key: "priority", label: "Priority" },
  { key: "assignee", label: "Assignee" },
  { key: "due", label: "Due" },
  { key: null, label: "Labels" },
];

export function TasksTableView() {
  const d = useLoaded();
  const fmt = useFmt();
  const ui = useUI();
  const actions = useActions();
  const toast = useToast();
  const lookup = useTaskLookup();
  const { filters, setFilters, clear } = useTaskFilters();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();

  const sortParam = params.get("sort");
  const sortKey: SortKey = SORT_KEYS.includes(sortParam as SortKey) ? (sortParam as SortKey) : "code";
  const sortDir: "asc" | "desc" = params.get("dir") === "desc" ? "desc" : "asc";
  const pageParam = Number(params.get("page")) || 1;

  const rows = useMemo(() => {
    const filtered = filterTasks(d.tasks, filters, { projects: d.projects, today: fmt.today, weekStartsOn: fmt.weekStartsOn });
    return sortTasks(filtered, sortKey, sortDir, { projects: d.projects, users: d.users });
  }, [d.tasks, d.projects, d.users, filters, fmt.today, fmt.weekStartsOn, sortKey, sortDir]);
  const page = paginate(rows, pageParam, PAGE_SIZE);
  const rowIds = useMemo(() => new Set(rows.map((t) => t.id)), [rows]);

  const replaceParams = (mutate: (sp: URLSearchParams) => void) => {
    const sp = new URLSearchParams(query);
    mutate(sp);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const onSort = (key: SortKey) => {
    const n = nextSort({ key: sortKey, dir: sortDir }, key);
    replaceParams((sp) => { sp.set("sort", n.key); sp.set("dir", n.dir); sp.delete("page"); });
  };
  const goPage = (p: number) => replaceParams((sp) => { if (p <= 1) sp.delete("page"); else sp.set("page", String(p)); });

  // Selection is scoped to the current view (filters, sort, page); it resets when any of them changes.
  const viewKey = `${query}`;
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({ key: viewKey, ids: [] });
  const selected = selection.key === viewKey ? selection.ids.filter((id) => rowIds.has(id)) : [];
  const setSelected = (ids: string[]) => setSelection({ key: viewKey, ids });
  const pageIds = page.items.map((t) => t.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const someOnPage = pageIds.some((id) => selected.includes(id));

  /** Selected tasks that can be edited; tasks in archived projects are read-only and skipped (and reported). */
  const writableSelected = (): Task[] => {
    const picked = selected.map((id) => d.tasks.find((x) => x.id === id)).filter((t): t is Task => !!t);
    const ok = picked.filter((t) => d.projects.find((p) => p.id === t.projectId)?.status !== "archived");
    if (ok.length < picked.length) toast({ message: `${picked.length - ok.length} skipped: archived project` });
    return ok;
  };
  const bulkStatus = (value: string) => {
    if (!value) return;
    for (const t of writableSelected()) actions.updateTask(t.id, { status: value as TaskStatus });
  };
  const bulkAssignee = (value: string) => {
    if (!value) return;
    const userId = value === "unassigned" ? null : value;
    let notMember = 0;
    for (const t of writableSelected()) {
      if (userId && !d.projects.find((p) => p.id === t.projectId)?.memberIds.includes(userId)) { notMember += 1; continue; }
      actions.updateTask(t.id, { assigneeId: userId });
    }
    if (notMember > 0) toast({ message: `${notMember} skipped: not a project member` });
  };
  const bulkLabel = (labelId: string) => {
    if (!labelId) return;
    for (const t of writableSelected()) {
      if (!t.labelIds.includes(labelId)) actions.updateTask(t.id, { labelIds: [...t.labelIds, labelId] });
    }
  };
  const bulkDelete = async () => {
    const ids = writableSelected().map((t) => t.id);
    if (ids.length === 0) return;
    const n = ids.length;
    const ok = await ui.confirm({
      title: n === 1 ? "Delete 1 task?" : `Delete ${n} tasks?`,
      message: "This permanently deletes the selected tasks, their comments and time entries.",
      confirmLabel: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    actions.deleteTasks(ids);
    setSelected([]);
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        description={`${rows.length} ${rows.length === 1 ? "task" : "tasks"}`}
        actions={<Button onClick={() => ui.openTaskForm()}>New task</Button>}
      />
      <div className="mb-4"><TaskFilterBar filters={filters} setFilters={setFilters} /></div>

      {selected.length > 0 ? (
        <div role="toolbar" aria-label="Bulk actions" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2">
          <span className="text-sm font-medium">{selected.length} selected</span>
          <Select aria-label="Bulk change status" className="w-40" value="" onChange={(e) => bulkStatus(e.target.value)}>
            <option value="">Set status…</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Bulk change assignee" className="w-44" value="" onChange={(e) => bulkAssignee(e.target.value)}>
            <option value="">Set assignee…</option>
            <option value="unassigned">Unassigned</option>
            {d.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
          <Select aria-label="Bulk add label" className="w-40" value="" onChange={(e) => bulkLabel(e.target.value)}>
            <option value="">Add label…</option>
            {d.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Button variant="danger" size="sm" onClick={bulkDelete}>Delete selected</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear selection</Button>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          title={hasActiveFilters(filters) ? "No tasks match these filters" : "No tasks yet"}
          description={hasActiveFilters(filters) ? "Try removing a filter or searching for something else." : "Create a task to get started."}
          action={hasActiveFilters(filters) ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : <Button onClick={() => ui.openTaskForm()}>New task</Button>}
        />
      ) : (
        <>
          <Table aria-label="Tasks">
            <thead>
              <tr>
                <Th className="w-10">
                  <input
                    type="checkbox"
                    className="size-4 rounded border-border accent-[var(--primary)]"
                    aria-label="Select all on this page"
                    checked={allOnPage}
                    ref={(el: HTMLInputElement | null) => { if (el) el.indeterminate = someOnPage && !allOnPage; }}
                    onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...pageIds])] : selected.filter((id) => !pageIds.includes(id)))}
                  />
                </Th>
                {COLUMNS.map((c) => (
                  <Th
                    key={c.label}
                    aria-sort={c.key ? (sortKey === c.key ? (sortDir === "asc" ? "ascending" : "descending") : "none") : undefined}
                  >
                    {c.key ? (
                      <button type="button" onClick={() => onSort(c.key!)} className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-text">
                        {c.label}
                        <span aria-hidden>{sortKey === c.key ? (sortDir === "asc" ? "▲" : "▼") : ""}</span>
                      </button>
                    ) : c.label}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.items.map((t) => {
                const isSel = selected.includes(t.id);
                const project = lookup.project(t.projectId);
                return (
                  <tr key={t.id} className={isSel ? "bg-surface-2 shadow-[inset_3px_0_0_var(--primary)]" : undefined}>
                    <Td>
                      <Checkbox
                        aria-label={`Select ${lookup.code(t)}`}
                        checked={isSel}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, t.id] : selected.filter((id) => id !== t.id))}
                      />
                    </Td>
                    <Td><TaskCode task={t} /></Td>
                    <Td><Link href={`/tasks/${t.id}`} className="font-medium text-text hover:text-primary hover:underline">{t.title}</Link></Td>
                    <Td>{project ? <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: project.color }} />{project.name}</span> : "—"}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td><PriorityBadge priority={t.priority} /></Td>
                    <Td><span className="inline-flex items-center gap-2"><UserAvatar userId={t.assigneeId} size={22} />{lookup.user(t.assigneeId ?? "")?.name ?? <span className="text-muted">Unassigned</span>}</span></Td>
                    <Td className="whitespace-nowrap"><DueDate task={t} /></Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {t.labelIds.map((id) => lookup.label(id)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <nav aria-label="Pagination" className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[13px] text-muted">Page {page.page} of {page.pageCount}</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page.page <= 1} onClick={() => goPage(page.page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page.page >= page.pageCount} onClick={() => goPage(page.page + 1)}>Next</Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
