"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { Button, Input, MultiSelect, Select } from "@/components/ui";
import { hasFilters, parseFilters, serializeFilters, type DueRange, type TaskFilters } from "@/lib/filters";
import { PRIORITY_LABEL, STATUS_LABEL, STATUS_ORDER } from "@/lib/ops";
import type { Priority, TaskStatus } from "@/lib/types";
import { useApp } from "./AppContext";

const KEEP = ["sort", "dir"];

/** Filters live in the URL query string so reloads and shared links keep them. */
export function useTaskFilters(): [TaskFilters, (patch: Partial<TaskFilters>) => void, () => void] {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const filters = useMemo(() => parseFilters(params), [params]);
  const go = useCallback((next: URLSearchParams) => {
    for (const k of KEEP) { const v = params.get(k); if (v) next.set(k, v); }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router]);
  const set = useCallback((patch: Partial<TaskFilters>) => go(serializeFilters({ ...parseFilters(params), ...patch })), [params, go]);
  const clear = useCallback(() => go(new URLSearchParams()), [go]);
  return [filters, set, clear];
}

export function FilterBar({ filters, onChange, onClear, hideProject, hideAssignee }: {
  filters: TaskFilters;
  onChange: (p: Partial<TaskFilters>) => void;
  onClear: () => void;
  hideProject?: boolean;
  hideAssignee?: boolean;
}) {
  const { data } = useApp();
  return (
    <div role="search" aria-label="Filter tasks" className="mb-4 flex flex-wrap items-center gap-2">
      <Input aria-label="Search tasks" placeholder="Filter by text…" value={filters.q} onChange={(e) => onChange({ q: e.target.value })} className="w-48" />
      <MultiSelect label="Status" value={filters.status} onChange={(v) => onChange({ status: v as TaskStatus[] })} options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
      <MultiSelect label="Priority" value={filters.priority} onChange={(v) => onChange({ priority: v as Priority[] })} options={(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} />
      <MultiSelect label="Label" value={filters.labels} onChange={(v) => onChange({ labels: v })} options={data.labels.map((l) => ({ value: l.id, label: l.name }))} />
      {hideAssignee ? null : (
        <Select aria-label="Assignee" value={filters.assignee} onChange={(e) => onChange({ assignee: e.target.value })} className="w-40">
          <option value="">Any assignee</option>
          <option value="none">Unassigned</option>
          {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      )}
      {hideProject ? null : (
        <Select aria-label="Project" value={filters.project} onChange={(e) => onChange({ project: e.target.value })} className="w-44">
          <option value="">All projects</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      )}
      <Select aria-label="Due date" value={filters.due} onChange={(e) => onChange({ due: e.target.value as DueRange })} className="w-36">
        <option value="">Any due date</option>
        <option value="overdue">Overdue</option>
        <option value="today">Today</option>
        <option value="week">This week</option>
        <option value="none">No date</option>
      </Select>
      {hasFilters(filters) ? <Button variant="ghost" size="sm" onClick={onClear}>Clear filters</Button> : null}
    </div>
  );
}
