"use client";
import { Button, Input, MultiSelect, Select } from "@/components/ui";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { countActiveFilters, DUE_OPTIONS, type DueFilter, type TaskFilters } from "@/lib/filters";
import type { Priority, TaskStatus } from "@/lib/types";
import { useData } from "./AppProvider";

export function FilterBar({ filters, onChange, onClear, hideProject = false }: { filters: TaskFilters; onChange: (p: Partial<TaskFilters>) => void; onClear: () => void; hideProject?: boolean }) {
  const { users, labels, projects } = useData();
  return (
    <div role="search" aria-label="Filter tasks" className="mb-4 flex flex-wrap items-center gap-2">
      <Input aria-label="Search tasks" placeholder="Search title or code…" className="w-56" value={filters.q} onChange={(e) => onChange({ q: e.target.value })} />
      <MultiSelect label="Status" value={filters.status} onChange={(v) => onChange({ status: v as TaskStatus[] })} options={STATUSES.map((s) => ({ id: s, label: STATUS_LABEL[s] }))} />
      <MultiSelect label="Priority" value={filters.priority} onChange={(v) => onChange({ priority: v as Priority[] })} options={PRIORITIES.map((s) => ({ id: s, label: PRIORITY_LABEL[s] }))} />
      <MultiSelect label="Labels" value={filters.labels} onChange={(v) => onChange({ labels: v })} options={labels.map((l) => ({ id: l.id, label: l.name }))} />
      <Select aria-label="Assignee" className="w-40" value={filters.assignee} onChange={(e) => onChange({ assignee: e.target.value })}>
        <option value="">Any assignee</option>
        <option value="none">Unassigned</option>
        {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </Select>
      {hideProject ? null : (
        <Select aria-label="Project" className="w-44" value={filters.project} onChange={(e) => onChange({ project: e.target.value })}>
          <option value="">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      )}
      <Select aria-label="Due date" className="w-36" value={filters.due} onChange={(e) => onChange({ due: e.target.value as DueFilter })}>
        {DUE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </Select>
      {countActiveFilters(hideProject ? { ...filters, project: "" } : filters) > 0 ? <Button variant="ghost" size="sm" onClick={onClear}>Clear filters</Button> : null}
    </div>
  );
}
