"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { Button, Checkbox, Input, Select } from "@/components/ui";
import { EMPTY_FILTERS, hasActiveFilters, parseFilters, serializeFilters, type DueFilter, type TaskFilters } from "@/lib/filters";
import { useApp } from "./AppProvider";
import { PRIORITIES, STATUSES } from "./common";

/** Filters live in the URL query string. Returns parsed filters and a setter. */
export function useUrlFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(sp), [sp]);
  const setParams = useCallback(
    (mut: (p: URLSearchParams) => void) => {
      const next = new URLSearchParams(sp.toString());
      mut(next);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [sp, router, pathname],
  );
  const setFilters = useCallback(
    (f: TaskFilters) => setParams((p) => {
      const n = serializeFilters(f, p);
      n.delete("page");
      for (const k of [...p.keys()]) p.delete(k);
      n.forEach((v, k) => p.set(k, v));
    }),
    [setParams],
  );
  return { filters, setFilters, params: sp, setParams };
}

function MultiFilter({ label, options, value, onChange }: { label: string; options: Array<{ id: string; label: string }>; value: string[]; onChange: (v: string[]) => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={ref} className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) ref.current?.removeAttribute("open"); }}>
      <summary className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-md border border-border bg-surface px-3 text-sm hover:bg-surface-2">
        {label}{value.length ? <span className="rounded-full bg-primary/15 px-1.5 text-xs text-primary">{value.length}</span> : null} <span aria-hidden>▾</span>
      </summary>
      <div className="absolute left-0 top-10 z-20 flex min-w-44 flex-col gap-2 rounded-lg border border-border bg-surface p-3 shadow-md">
        {options.length === 0 ? <span className="text-[13px] text-muted">None available</span> : null}
        {options.map((o) => (
          <Checkbox key={o.id} label={o.label} checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />
        ))}
      </div>
    </details>
  );
}

export function FilterBar({ filters, onChange, hideProject, hideAssignee }: { filters: TaskFilters; onChange: (f: TaskFilters) => void; hideProject?: boolean; hideAssignee?: boolean }) {
  const { data } = useApp();
  const [q, setQ] = useState(filters.q);
  const set = (patch: Partial<TaskFilters>) => onChange({ ...filters, ...patch });
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="search" aria-label="Filter tasks">
      <Input
        aria-label="Search tasks"
        placeholder="Search title or code…"
        className="w-52"
        value={q}
        onChange={(e) => { setQ(e.target.value); set({ q: e.target.value }); }}
      />
      <MultiFilter label="Status" options={STATUSES} value={filters.status} onChange={(v) => set({ status: v as TaskFilters["status"] })} />
      <MultiFilter label="Priority" options={PRIORITIES} value={filters.priority} onChange={(v) => set({ priority: v as TaskFilters["priority"] })} />
      <MultiFilter label="Labels" options={data.labels.map((l) => ({ id: l.id, label: l.name }))} value={filters.labels} onChange={(v) => set({ labels: v })} />
      {hideAssignee ? null : (
        <Select aria-label="Assignee" className="w-40" value={filters.assignee} onChange={(e) => set({ assignee: e.target.value })}>
          <option value="">Any assignee</option>
          <option value="none">Unassigned</option>
          {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      )}
      {hideProject ? null : (
        <Select aria-label="Project" className="w-40" value={filters.project} onChange={(e) => set({ project: e.target.value })}>
          <option value="">All projects</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      )}
      <Select aria-label="Due date" className="w-36" value={filters.due} onChange={(e) => set({ due: e.target.value as DueFilter })}>
        <option value="">Any due date</option>
        <option value="overdue">Overdue</option>
        <option value="today">Today</option>
        <option value="week">This week</option>
        <option value="none">No date</option>
      </Select>
      {hasActiveFilters(filters) ? <Button variant="ghost" onClick={() => { setQ(""); onChange({ ...EMPTY_FILTERS, project: hideProject ? filters.project : "" }); }}>Clear filters</Button> : null}
    </div>
  );
}
