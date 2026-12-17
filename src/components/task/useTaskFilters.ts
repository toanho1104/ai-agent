"use client";
import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { emptyFilters, parseFilters, serializeFilters, type TaskFilters } from "@/lib/filters";

/** href for a filter state on a path: no "?" when there are no active filters. */
export function filtersHref(pathname: string, f: TaskFilters): string {
  const qs = serializeFilters(f);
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
    (f: TaskFilters) => router.replace(filtersHref(pathname, f), { scroll: false }),
    [router, pathname],
  );
  const clear = useCallback(() => setFilters(emptyFilters), [setFilters]);
  return { filters, setFilters, clear };
}
