/** RFC 4180 quoting. Values starting with "=" are kept literal (no formula stripping). */
export function escapeCsvField(v: string | number): string {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Array<Array<string | number>>): string {
  return rows.map((r) => r.map(escapeCsvField).join(",")).join("\r\n");
}
