"use client";
import { Button, Input, Select, cn } from "@/components/ui";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, hasFilters, type DueRange, type TaskFilters } from "@/lib/filters";
import { useDB } from "@/components/app/context";

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: Array<{ id: T; label: string }>; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-xs font-medium text-muted">{label}</span>
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button key={o.id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
            className={cn("rounded-full border px-2.5 py-0.5 text-xs", on ? "border-primary bg-primary/15 text-primary" : "border-border text-muted hover:bg-surface-2")}>
            {on ? "✓ " : ""}{o.label}
          </button>
        );
      })}
    </div>
  );
}

export function FiltersBar({ filters, setFilters, clear, hide = [] }: { filters: TaskFilters; setFilters: (p: Partial<TaskFilters>) => void; clear: () => void; hide?: Array<"project" | "assignee"> }) {
  const { data } = useDB();
  return (
    <div className="mb-4 space-y-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Search tasks" placeholder="Search title or code…" value={filters.q} onChange={(e) => setFilters({ q: e.target.value })} className="max-w-60" />
        {hide.includes("project") ? null : (
          <Select aria-label="Project" value={filters.project} onChange={(e) => setFilters({ project: e.target.value })} className="w-44">
            <option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        )}
        {hide.includes("assignee") ? null : (
          <Select aria-label="Assignee" value={filters.assignee} onChange={(e) => setFilters({ assignee: e.target.value })} className="w-40">
            <option value="">Any assignee</option><option value="unassigned">Unassigned</option>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
        <Select aria-label="Due" value={filters.due} onChange={(e) => setFilters({ due: e.target.value as DueRange | "" })} className="w-36">
          <option value="">Any due date</option><option value="overdue">Overdue</option><option value="today">Today</option><option value="week">This week</option><option value="none">No date</option>
        </Select>
        {hasFilters(filters) ? <Button variant="ghost" size="sm" onClick={clear}>Clear filters</Button> : null}
      </div>
      <Chips label="Status" options={STATUSES.map((s) => ({ id: s, label: STATUS_LABEL[s] }))} value={filters.status} onChange={(status) => setFilters({ status })} />
      <Chips label="Priority" options={PRIORITIES.map((s) => ({ id: s, label: PRIORITY_LABEL[s] }))} value={filters.priority} onChange={(priority) => setFilters({ priority })} />
      {data.labels.length ? <Chips label="Label" options={data.labels.map((l) => ({ id: l.id, label: l.name }))} value={filters.label} onChange={(label) => setFilters({ label })} /> : null}
    </div>
  );
}
