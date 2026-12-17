export type CsvCell = string | number | null | undefined;

export function escapeCsvCell(v: CsvCell): string {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCsv(rows: CsvCell[][]): string {
  return rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n");
}
