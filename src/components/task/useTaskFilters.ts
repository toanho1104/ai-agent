"use client";
import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { emptyFilters, parseFilters, serializeFilters, type TaskFilters } from "@/lib/filters";

const FILTER_KEYS = ["q", "status", "priority", "assignee", "label", "project", "due", "completed"];

/**
 * href for a filter state on a path. Starts from the current params: filter keys and `page` are
 * replaced/dropped, every other param (e.g. `sort`, `dir`) is preserved. No "?" when nothing remains.
 */
export function filtersHref(pathname: string, f: TaskFilters, current: URLSearchParams | string = ""): string {
  const sp = new URLSearchParams(typeof current === "string" ? current : current.toString());
  for (const k of [...FILTER_KEYS, "page"]) sp.delete(k);
  const rest = sp.toString();
  const qs = [rest, serializeFilters(f)].filter(Boolean).join("&");
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * URL-backed task filters (query string is the source of truth, updated with router.replace, no scroll).
 * Uses useSearchParams, so the page must render the component that calls this inside <Suspense>
 * (Next 16 + cacheComponents).
 */
export function useTaskFilters(): { filters: TaskFilters; setFilters(f: TaskFilters): void; clear(): void } {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const key = params.toString();
  const filters = useMemo(() => parseFilters(key), [key]);
  const setFilters = useCallback(
    (f: TaskFilters) => router.replace(filtersHref(pathname, f, key), { scroll: false }),
    [router, pathname, key],
  );
  const clear = useCallback(() => setFilters(emptyFilters), [setFilters]);
  return { filters, setFilters, clear };
}
