"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { EMPTY_FILTERS, parseFilters, serializeFilters, type TaskFilters } from "@/lib/filters";

/** Filters (and sort/page params) live in the URL query string. */
export function useTaskFilters() {
  const sp = useSearchParams();
  const pathname = usePathname();
  const key = sp.toString();
  const filters = useMemo(() => parseFilters(new URLSearchParams(key)), [key]);

  const replace = useCallback((params: URLSearchParams) => {
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [pathname]);

  const setFilters = useCallback((patch: Partial<TaskFilters>) => {
    const current = new URLSearchParams(window.location.search);
    const params = serializeFilters({ ...parseFilters(current), ...patch }, current);
    params.delete("page");
    replace(params);
  }, [replace]);
  const clear = useCallback(() => {
    const params = serializeFilters(EMPTY_FILTERS, new URLSearchParams(window.location.search));
    params.delete("page");
    replace(params);
  }, [replace]);
  const setParam = useCallback((name: string, value: string | null) => {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(name, value);
    else params.delete(name);
    replace(params);
  }, [replace]);
  return { filters, setFilters, clear, setParam, params: sp };
}
