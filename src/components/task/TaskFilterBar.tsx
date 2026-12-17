"use client";
import { useCallback, useId, useState } from "react";
import { Button, Checkbox, Input, Popover, Select } from "@/components/ui";
import { hasActiveFilters, emptyFilters, type TaskFilters } from "@/lib/filters";
import { useLoaded } from "@/store/hooks";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "./shared";

function MultiSelect<T extends string>({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  selected: T[];
  onChange: (next: T[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const panelId = useId();
  return (
    <Popover
      open={open}
      onClose={close}
      align="left"
      className="min-w-48 p-2"
      trigger={
        <Button
          variant="secondary"
          size="sm"
          aria-label={`${label} filter`}
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-haspopup="true"
          onClick={() => setOpen((o) => !o)}
        >
          {label}{selected.length ? ` (${selected.length})` : ""}
        </Button>
      }
    >
      <div id={panelId} role="group" aria-label={`${label} options`} className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
        {options.length === 0 ? <p className="px-1 text-[13px] text-muted">No options</p> : null}
        {options.map((o) => (
          <Checkbox
            key={o.value}
            label={o.label}
            checked={selected.includes(o.value)}
            onChange={(e) => onChange(e.target.checked ? [...selected, o.value] : selected.filter((v) => v !== o.value))}
          />
        ))}
      </div>
    </Popover>
  );
}

/**
 * Filter controls for the table, board and My tasks. Controlled: pair with useTaskFilters().
 * lockProject disables the project select (e.g. on a project's board).
 */
export function TaskFilterBar({
  filters,
  setFilters,
  lockProject = false,
}: {
  filters: TaskFilters;
  setFilters: (f: TaskFilters) => void;
  lockProject?: boolean;
}) {
  const data = useLoaded();
  const set = (patch: Partial<TaskFilters>) => setFilters({ ...filters, ...patch });
  // Keep typing responsive while the URL round-trips: local text, re-synced when the URL value changes elsewhere.
  const [text, setText] = useState(filters.q);
  const [seenQ, setSeenQ] = useState(filters.q);
  if (seenQ !== filters.q) {
    setSeenQ(filters.q);
    setText(filters.q);
  }
  const active = hasActiveFilters(lockProject ? { ...filters, project: "" } : filters);

  return (
    <div role="search" aria-label="Task filters" className="flex flex-wrap items-center gap-2">
      <Input
        type="search"
        aria-label="Search tasks"
        placeholder="Search title or code"
        className="w-52"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSeenQ(e.target.value);
          set({ q: e.target.value });
        }}
      />
      <MultiSelect label="Status" options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} selected={filters.status} onChange={(status) => set({ status })} />
      <MultiSelect label="Priority" options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} selected={filters.priority} onChange={(priority) => set({ priority })} />
      <Select aria-label="Assignee" className="w-40" value={filters.assignee} onChange={(e) => set({ assignee: e.target.value })}>
        <option value="">All assignees</option>
        <option value="unassigned">Unassigned</option>
        {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </Select>
      <MultiSelect label="Labels" options={data.labels.map((l) => ({ value: l.id, label: l.name }))} selected={filters.label} onChange={(label) => set({ label })} />
      <Select aria-label="Project" className="w-40" value={filters.project} disabled={lockProject} onChange={(e) => set({ project: e.target.value })}>
        <option value="">All projects</option>
        {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.status === "archived" ? " (archived)" : ""}</option>)}
      </Select>
      <Select aria-label="Due date" className="w-36" value={filters.due} onChange={(e) => set({ due: e.target.value as TaskFilters["due"] })}>
        <option value="">Any due date</option>
        <option value="overdue">Overdue</option>
        <option value="today">Today</option>
        <option value="week">This week</option>
        <option value="none">No date</option>
      </Select>
      {filters.completed === "7d" ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-info-bg py-0.5 pl-2.5 pr-1 text-xs text-info">
          Completed in last 7 days
          <button
            type="button"
            aria-label="Remove completed filter"
            className="rounded-full px-1.5 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => set({ completed: "" })}
          >
            <span aria-hidden="true">×</span>
          </button>
        </span>
      ) : null}
      {active ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setFilters(lockProject ? { ...emptyFilters, project: filters.project } : emptyFilters)}
        >
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
