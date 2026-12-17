"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, Checkbox, Input, Select } from "@/components/ui";
import { EMPTY_FILTERS, hasFilters, parseFilters, serializeFilters, type DueFilter, type TaskFilters } from "@/lib/filters";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/labels";
import { useApp } from "./context";

/** URL-backed filters: returns current filters, a setter, and a href-preserving query writer. */
export function useFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(new URLSearchParams(params.toString())), [params]);
  const replaceParams = (p: URLSearchParams) => { const s = p.toString(); router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }); };
  const setFilters = (f: TaskFilters) => { const p = serializeFilters(f, new URLSearchParams(params.toString())); p.delete("page"); replaceParams(p); };
  return { filters, setFilters, params, replaceParams };
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function MultiPick<T extends string>({ label, options, value, onChange }: { label: string; options: Array<{ id: T; label: string }>; value: T[]; onChange: (v: T[]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button variant="secondary" size="sm" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} onBlur={(e) => { if (!e.currentTarget.parentElement?.contains(e.relatedTarget)) setOpen(false); }}>
        {label}{value.length ? ` (${value.length})` : ""} ▾
      </Button>
      {open ? (
        <div className="absolute left-0 top-9 z-20 flex w-48 flex-col gap-2 rounded-md border border-border bg-surface p-3 shadow-md" onBlur={(e) => { if (!e.currentTarget.parentElement?.contains(e.relatedTarget)) setOpen(false); }}>
          {options.length === 0 ? <span className="text-[13px] text-muted">None</span> : options.map((o) => <Checkbox key={o.id} label={o.label} checked={value.includes(o.id)} onChange={() => onChange(toggle(value, o.id))} />)}
        </div>
      ) : null}
    </div>
  );
}

export function FilterBar({ filters, setFilters, hideProject }: { filters: TaskFilters; setFilters: (f: TaskFilters) => void; hideProject?: boolean }) {
  const { data } = useApp();
  const set = (p: Partial<TaskFilters>) => setFilters({ ...filters, ...p });
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="search" aria-label="Filter tasks">
      <Input aria-label="Search tasks" placeholder="Filter by text…" className="w-48" value={filters.q} onChange={(e) => set({ q: e.target.value })} />
      <MultiPick label="Status" options={STATUSES.map((s) => ({ id: s, label: STATUS_LABEL[s] }))} value={filters.status} onChange={(status) => set({ status })} />
      <MultiPick label="Priority" options={PRIORITIES.map((s) => ({ id: s, label: PRIORITY_LABEL[s] }))} value={filters.priority} onChange={(priority) => set({ priority })} />
      <MultiPick label="Labels" options={data.labels.map((l) => ({ id: l.id, label: l.name }))} value={filters.labels} onChange={(labels) => set({ labels })} />
      <Select aria-label="Assignee" className="w-40" value={filters.assignee} onChange={(e) => set({ assignee: e.target.value })}>
        <option value="">Any assignee</option>
        <option value="none">Unassigned</option>
        {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </Select>
      {hideProject ? null : (
        <Select aria-label="Project" className="w-44" value={filters.project} onChange={(e) => set({ project: e.target.value })}>
          <option value="">All projects</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      )}
      <Select aria-label="Due" className="w-36" value={filters.due} onChange={(e) => set({ due: e.target.value as DueFilter })}>
        <option value="">Any due date</option>
        <option value="overdue">Overdue</option>
        <option value="today">Today</option>
        <option value="week">This week</option>
        <option value="none">No date</option>
      </Select>
      {hasFilters(filters) ? <Button variant="ghost" size="sm" onClick={() => setFilters({ ...EMPTY_FILTERS, project: hideProject ? filters.project : "" })}>Clear filters</Button> : null}
    </div>
  );
}
