export function escapeCSV(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCSV(rows: Array<Array<string | number | null | undefined>>): string {
  return rows.map((r) => r.map(escapeCSV).join(",")).join("\r\n");
}
