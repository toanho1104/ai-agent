"use client";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Checkbox, Input, Select } from "@/components/ui";
import { parseFilters, serializeFilters, type TaskFilters } from "@/lib/filters";
import { useAppData } from "@/lib/store";
import { PRIORITY_LABELS, STATUS_LABELS } from "./badges";

const FILTER_KEYS = ["q", "status", "priority", "assignee", "labels", "project", "due", "completed"];
export type FilterField = "q" | "status" | "priority" | "assignee" | "labels" | "project" | "due";

/** Writes URL params with router.replace; null deletes. Changing anything but `page` resets page. */
export function useUrlParams() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const set = useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) { if (v === null) next.delete(k); else next.set(k, v); }
    if (!("page" in patch)) next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname, sp]);
  return { sp, set };
}

export function useTaskFilters() {
  const { sp, set } = useUrlParams();
  const filters = useMemo(() => parseFilters(sp), [sp]);
  const setFilters = useCallback((patch: Partial<TaskFilters>) => {
    const ser = serializeFilters({ ...filters, ...patch });
    const out: Record<string, string | null> = {};
    for (const k of FILTER_KEYS) out[k] = ser.get(k);
    set(out);
  }, [filters, set]);
  const clear = useCallback(() => set(Object.fromEntries(FILTER_KEYS.map((k) => [k, null]))), [set]);
  return { filters, setFilters, clear };
}

function MultiSelect({ label, options, value, onChange }: { label: string; options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <details className="relative">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center gap-1 rounded-md border border-border bg-surface px-3 text-sm">
        {label}{value.length ? ` (${value.length})` : ""}
      </summary>
      <div role="group" aria-label={label} className="absolute z-20 mt-1 flex min-w-44 flex-col gap-2 rounded-md border border-border bg-surface p-3 shadow-md">
        {options.length === 0 ? <span className="text-xs text-muted">None available</span> : null}
        {options.map((o) => (
          <Checkbox key={o.id} label={o.label} checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />
        ))}
      </div>
    </details>
  );
}

function SearchBox({ value, onCommit }: { value: string; onCommit: (q: string) => void }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout>>();
  if (seen !== value) { setSeen(value); setText(value); } // URL changed externally (e.g. Clear filters)
  return (
    <Input
      type="search"
      aria-label="Search tasks"
      placeholder="Search tasks"
      className="w-56"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        clearTimeout(timer);
        const v = e.target.value;
        setTimer(setTimeout(() => onCommit(v), 250));
      }}
    />
  );
}

export function TaskFilterBar({ hide = [], extra }: { hide?: FilterField[]; extra?: ReactNode }) {
  const data = useAppData()!;
  const { filters, setFilters, clear } = useTaskFilters();
  const show = (f: FilterField) => !hide.includes(f);
  const active = filters.q || filters.status.length || filters.priority.length || filters.assignee || filters.labels.length || filters.project || filters.due || filters.completed;
  return (
    <div role="search" aria-label="Filter tasks" className="mb-4 flex flex-wrap items-center gap-2">
      {show("q") ? <SearchBox value={filters.q} onCommit={(q) => setFilters({ q })} /> : null}
      {show("status") ? (
        <MultiSelect label="Status" value={filters.status} onChange={(v) => setFilters({ status: v as TaskFilters["status"] })}
          options={Object.entries(STATUS_LABELS).map(([id, label]) => ({ id, label }))} />
      ) : null}
      {show("priority") ? (
        <MultiSelect label="Priority" value={filters.priority} onChange={(v) => setFilters({ priority: v as TaskFilters["priority"] })}
          options={Object.entries(PRIORITY_LABELS).map(([id, label]) => ({ id, label }))} />
      ) : null}
      {show("labels") ? (
        <MultiSelect label="Labels" value={filters.labels} onChange={(labels) => setFilters({ labels })}
          options={data.labels.map((l) => ({ id: l.id, label: l.name }))} />
      ) : null}
      {show("assignee") ? (
        <Select aria-label="Assignee" className="w-40" value={filters.assignee ?? ""} onChange={(e) => setFilters({ assignee: e.target.value || null })}>
          <option value="">Any assignee</option>
          <option value="none">Unassigned</option>
          {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      ) : null}
      {show("project") ? (
        <Select aria-label="Project" className="w-40" value={filters.project ?? ""} onChange={(e) => setFilters({ project: e.target.value || null })}>
          <option value="">All projects</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      ) : null}
      {show("due") ? (
        <Select aria-label="Due date" className="w-40" value={filters.due} onChange={(e) => setFilters({ due: e.target.value as TaskFilters["due"] })}>
          <option value="">Any due date</option>
          <option value="overdue">Overdue</option>
          <option value="today">Due today</option>
          <option value="week">Due this week</option>
          <option value="none">No due date</option>
        </Select>
      ) : null}
      {extra}
      {active ? <Button variant="ghost" size="sm" onClick={clear}>Clear filters</Button> : null}
    </div>
  );
}
