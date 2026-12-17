/** RFC 4180 style escaping: quote fields containing comma, quote, CR or LF; double inner quotes. */
export function csvField(v: string | number | null | undefined): string {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const toCsv = (rows: Array<Array<string | number | null | undefined>>) => rows.map((r) => r.map(csvField).join(",")).join("\r\n");
