export interface Page { limit: number; offset: number; }
/** Reads ?page and ?pageSize (1-based page, at most 100 per page). */
export function pageOf(q: { page?: string; pageSize?: string }): Page {
  const size = Math.min(100, Math.max(1, Number(q.pageSize) || 20));
  return { limit: size, offset: (Math.max(1, Number(q.page) || 1) - 1) * size };
}
