"use client";
import { useState } from "react";
import { Button, Input, MultiSelect, Select } from "@/components/ui";
import { hasFilters, type DueFilter, type TaskFilters } from "@/lib/filters";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/selectors";
import { useDB } from "@/lib/store";
import type { Priority, TaskStatus } from "@/lib/types";

export function FilterBar({ filters, onChange, onClear, hide = [] }: { filters: TaskFilters; onChange: (f: TaskFilters) => void; onClear: () => void; hide?: Array<"project" | "status" | "assignee"> }) {
  const d = useDB();
  const [local, setLocal] = useState(filters.q);
  const [prevQ, setPrevQ] = useState(filters.q);
  if (filters.q !== prevQ) { setPrevQ(filters.q); setLocal(filters.q); }
  const set = (patch: Partial<TaskFilters>) => onChange({ ...filters, ...patch });
  return (
    <div role="search" aria-label="Filter tasks" className="mb-4 flex flex-wrap items-center gap-2">
      <Input aria-label="Search tasks" placeholder="Filter by title or code…" className="w-56!" value={local} onChange={(e) => { setLocal(e.target.value); set({ q: e.target.value }); }} />
      {hide.includes("status") ? null : <MultiSelect label="Status" options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} value={filters.status} onChange={(v) => set({ status: v as TaskStatus[] })} />}
      <MultiSelect label="Priority" options={PRIORITIES.map((s) => ({ value: s, label: PRIORITY_LABEL[s] }))} value={filters.priority} onChange={(v) => set({ priority: v as Priority[] })} />
      <MultiSelect label="Labels" options={d.labels.map((l) => ({ value: l.id, label: l.name }))} value={filters.labels} onChange={(v) => set({ labels: v })} />
      {hide.includes("assignee") ? null : (
        <Select aria-label="Assignee" className="w-40!" value={filters.assignee} onChange={(e) => set({ assignee: e.target.value })}>
          <option value="">Any assignee</option>
          <option value="unassigned">Unassigned</option>
          {d.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      )}
      {hide.includes("project") ? null : (
        <Select aria-label="Project" className="w-40!" value={filters.project} onChange={(e) => set({ project: e.target.value })}>
          <option value="">All projects</option>
          {d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      )}
      <Select aria-label="Due date" className="w-36!" value={filters.due} onChange={(e) => set({ due: e.target.value as DueFilter })}>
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
