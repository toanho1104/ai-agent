"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { filtersToParams, parseFilters, type TaskFilters } from "@/lib/filters";

/** Filters stored in the URL query string (other params such as sort/page are preserved). */
export function useTaskFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const filters = useMemo(() => parseFilters(params), [params]);
  const update = useCallback((next: TaskFilters, extra?: Record<string, string | null>) => {
    const p = filtersToParams(next);
    for (const k of ["sort", "dir"]) { const v = params.get(k); if (v) p.set(k, v); }
    for (const [k, v] of Object.entries(extra ?? {})) { if (v === null) p.delete(k); else p.set(k, v); }
    const qs = p.toString();
    router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
  }, [params, router, path]);
  const setFilters = useCallback((patch: Partial<TaskFilters>) => update({ ...filters, ...patch }, { page: null }), [filters, update]);
  const clear = useCallback(() => update({ q: "", status: [], priority: [], assignee: "", label: [], project: "", due: "" }, { page: null }), [update]);
  return { filters, setFilters, clear, params, update };
}
