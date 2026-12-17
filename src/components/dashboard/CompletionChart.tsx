"use client";
import { formatDate } from "@/lib/dates";
import type { DateFormat, ISODate } from "@/lib/types";

export type Bar = { date: ISODate; count: number; x: number; y: number; width: number; height: number };

export const CHART = { width: 560, height: 180, padTop: 16, padBottom: 24, gap: 6 } as const;

/** Pure bar geometry. Bars with a zero count get height 0; the tallest bar fills the plot. */
export function barGeometry(series: Array<{ date: ISODate; count: number }>): { bars: Bar[]; max: number } {
  const max = Math.max(1, ...series.map((s) => s.count));
  const plotH = CHART.height - CHART.padTop - CHART.padBottom;
  const slot = CHART.width / Math.max(1, series.length);
  const width = Math.max(1, slot - CHART.gap);
  const bars = series.map((s, i) => {
    const height = (s.count / max) * plotH;
    return { date: s.date, count: s.count, x: i * slot + CHART.gap / 2, y: CHART.padTop + plotH - height, width, height };
  });
  return { bars, max };
}

const plural = (n: number) => `${n} task${n === 1 ? "" : "s"}`;

export function CompletionChart({ series, dateFormat }: { series: Array<{ date: ISODate; count: number }>; dateFormat: DateFormat }) {
  const { bars } = barGeometry(series);
  const total = series.reduce((a, s) => a + s.count, 0);
  const summary = `Tasks completed per day over the last ${series.length} days: ${plural(total)} in total.`;
  const baseline = CHART.height - CHART.padBottom;
  return (
    <div>
      <svg role="img" aria-label={summary} viewBox={`0 0 ${CHART.width} ${CHART.height}`} className="h-auto w-full text-primary">
        <line x1={0} x2={CHART.width} y1={baseline} y2={baseline} stroke="currentColor" className="text-border" strokeWidth={1} />
        {bars.map((b) => {
          const label = `${formatDate(b.date, dateFormat)}: ${plural(b.count)} completed`;
          return (
            <g key={b.date}>
              <rect x={b.x} y={b.y} width={b.width} height={b.height} rx={2} fill="currentColor" aria-label={label}>
                <title>{label}</title>
              </rect>
              {b.count > 0 ? (
                <text x={b.x + b.width / 2} y={b.y - 4} textAnchor="middle" fontSize={11} fill="currentColor" className="text-muted">{b.count}</text>
              ) : null}
              <text x={b.x + b.width / 2} y={CHART.height - 8} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted">
                {b.date.slice(8)}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>Tasks completed per day</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Completed tasks</th></tr></thead>
        <tbody>
          {series.map((s) => (
            <tr key={s.date}><th scope="row">{formatDate(s.date, dateFormat)}</th><td>{s.count}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
