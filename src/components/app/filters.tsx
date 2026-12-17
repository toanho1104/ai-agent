"use client";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, cn, Field, Input, Select } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { DUE_LABEL, EMPTY_FILTERS, hasActiveFilters, parseFilters, PRIORITIES, PRIORITY_LABEL, serializeFilters, STATUS_LABEL, STATUSES, type DueFilter, type TaskFilters } from "@/lib/filters";

/** Filters live in the URL query string, so reloads and shared links keep them. */
export function useTaskFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const spString = sp.toString();
  const filters = useMemo(() => parseFilters(new URLSearchParams(spString)), [spString]);

  const setParams = (mutate: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(spString);
    mutate(p);
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const update = (patch: Partial<TaskFilters>) => {
    const next = serializeFilters({ ...filters, ...patch });
    setParams((p) => {
      for (const k of ["q", "status", "priority", "assignee", "label", "project", "due", "page"]) p.delete(k);
      next.forEach((v, k) => p.set(k, v));
    });
  };
  const clear = () => update({ ...EMPTY_FILTERS });
  return { filters, update, clear, setParams, params: sp, active: hasActiveFilters(filters) };
}

function ChipGroup<T extends string>({ label, options, value, onChange }: { label: string; options: Array<{ id: T; label: string }>; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="text-[13px] text-muted">{label}:</span>
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
            className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", on ? "border-primary bg-primary/15 text-primary" : "border-border text-muted hover:bg-surface-2")}
          >
            {on ? "✓ " : ""}{o.label}
          </button>
        );
      })}
    </div>
  );
}

export type FilterField = "project" | "assignee";

export function FilterBar({ hide = [], filterState }: { hide?: FilterField[]; filterState: ReturnType<typeof useTaskFilters> }) {
  const { data } = useApp();
  const { filters, update, clear, active } = filterState;
  const [q, setQ] = useState(filters.q);
  const [lastQ, setLastQ] = useState(filters.q);
  if (lastQ !== filters.q) { setLastQ(filters.q); setQ(filters.q); }

  useEffect(() => {
    if (q === filters.q) return;
    const id = window.setTimeout(() => update({ q }), 250);
    return () => window.clearTimeout(id);
  });

  return (
    <div className="mb-4 space-y-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Search">{(p) => <Input {...p} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title or code" />}</Field>
        {hide.includes("project") ? null : (
          <Field label="Project">
            {(p) => (
              <Select {...p} value={filters.project} onChange={(e) => update({ project: e.target.value })}>
                <option value="">All projects</option>
                {data.projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
              </Select>
            )}
          </Field>
        )}
        {hide.includes("assignee") ? null : (
          <Field label="Assignee">
            {(p) => (
              <Select {...p} value={filters.assignee} onChange={(e) => update({ assignee: e.target.value })}>
                <option value="">Anyone</option>
                <option value="unassigned">Unassigned</option>
                {data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </Select>
            )}
          </Field>
        )}
        <Field label="Due">
          {(p) => (
            <Select {...p} value={filters.due} onChange={(e) => update({ due: e.target.value as DueFilter })}>
              <option value="">Any time</option>
              {(Object.keys(DUE_LABEL) as Array<keyof typeof DUE_LABEL>).map((k) => <option key={k} value={k}>{DUE_LABEL[k]}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <ChipGroup label="Status" options={STATUSES.map((s) => ({ id: s, label: STATUS_LABEL[s] }))} value={filters.status} onChange={(status) => update({ status })} />
        <ChipGroup label="Priority" options={PRIORITIES.map((s) => ({ id: s, label: PRIORITY_LABEL[s] }))} value={filters.priority} onChange={(priority) => update({ priority })} />
        {data.labels.length ? <ChipGroup label="Label" options={data.labels.map((l) => ({ id: l.id, label: l.name }))} value={filters.label} onChange={(label) => update({ label })} /> : null}
      </div>
      {active ? <div><Button size="sm" variant="secondary" onClick={clear}>Clear filters</Button></div> : null}
    </div>
  );
}
