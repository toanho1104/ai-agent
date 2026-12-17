"use client";
import { useFormatDate } from "@/lib/store";

export function CompletionChart({ days }: { days: Array<{ date: string; count: number }> }) {
  const fmt = useFormatDate();
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((a, d) => a + d.count, 0);
  const W = 560, H = 190, padL = 28, padB = 24, padT = 10;
  const bw = (W - padL) / days.length;
  const ch = H - padB - padT;
  const ticks = Array.from(new Set([0, Math.ceil(max / 2), max]));
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tasks completed per day over the last ${days.length} days, ${total} in total`} className="h-auto w-full">
        {ticks.map((t) => {
          const y = padT + ch - (t / max) * ch;
          return (
            <g key={t}>
              <line x1={padL} x2={W} y1={y} y2={y} className="stroke-border" strokeWidth={1} />
              <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-muted" fontSize={10}>{t}</text>
            </g>
          );
        })}
        {days.map((d, i) => {
          const h = (d.count / max) * ch;
          const x = padL + i * bw + bw * 0.18;
          return (
            <g key={d.date}>
              <rect x={x} y={padT + ch - h} width={bw * 0.64} height={Math.max(h, d.count ? 2 : 0)} rx={3} className="fill-primary">
                <title>{`${fmt(d.date)}: ${d.count} completed`}</title>
              </rect>
              <text x={x + bw * 0.32} y={H - 8} textAnchor="middle" className="fill-muted" fontSize={10}>{d.date.slice(8)}</text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>Tasks completed per day</caption>
        <thead><tr><th>Date</th><th>Completed</th></tr></thead>
        <tbody>{days.map((d) => <tr key={d.date}><td>{fmt(d.date)}</td><td>{d.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
