"use client";
import { useFormatDate } from "./common";

/** Accessible SVG bar chart: role="img" summary, per-bar <title>, and a visually hidden data table. */
export function BarChart({ data, label }: { data: Array<{ date: string; count: number }>; label: string }) {
  const fmt = useFormatDate();
  const max = Math.max(4, ...data.map((d) => d.count));
  const W = 560, H = 180, padL = 24, padB = 22, padT = 10;
  const bw = (W - padL) / data.length;
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}. ${total} tasks completed in total.`} className="mx-auto h-auto max-h-64 w-full">
        {[0, 0.5, 1].map((f) => {
          const y = padT + (H - padB - padT) * (1 - f);
          return (
            <g key={f}>
              <line x1={padL} x2={W} y1={y} y2={y} className="stroke-border" strokeWidth={1} />
              <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-muted" fontSize={10}>{Math.round(max * f)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = ((H - padB - padT) * d.count) / max;
          const x = padL + i * bw + bw * 0.15;
          return (
            <g key={d.date}>
              <rect x={x} y={H - padB - h} width={bw * 0.7} height={Math.max(h, d.count ? 2 : 0)} rx={3} className="fill-primary">
                <title>{`${fmt(d.date)}: ${d.count} completed`}</title>
              </rect>
              {i % 2 === (data.length - 1) % 2 ? <text x={x + bw * 0.35} y={H - 6} textAnchor="middle" className="fill-muted" fontSize={10}>{d.date.slice(8)}</text> : null}
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead><tr><th>Date</th><th>Tasks completed</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.date}><td>{fmt(d.date)}</td><td>{d.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
