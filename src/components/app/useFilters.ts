"use client";
import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EMPTY_FILTERS, parseFilters, writeFilters, type TaskFilters } from "@/lib/filters";

/** Query-string backed state. Filters live in the URL so reloads and shared links keep them. */
export function useQueryParams() {
  const sp = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const update = useCallback((fn: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    fn(p);
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [sp, pathname, router]);
  return { params: sp, update };
}

export function useFilters(fixed?: Partial<TaskFilters>) {
  const { params, update } = useQueryParams();
  const parsed = useMemo(() => parseFilters(new URLSearchParams(params.toString())), [params]);
  const filters = useMemo(() => ({ ...parsed, ...fixed }), [parsed, fixed]);
  const setFilters = useCallback((f: TaskFilters) => update((p) => { writeFilters(p, f); p.delete("page"); }), [update]);
  const clear = useCallback(() => setFilters({ ...EMPTY_FILTERS, ...fixed }), [setFilters, fixed]);
  return { filters, setFilters, clear };
}
