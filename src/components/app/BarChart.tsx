import { useFmt } from "./AppProvider";

/** Accessible SVG bar chart: each bar has a <title> and an aria-label; a visually hidden table mirrors the data. */
export function BarChart({ data, label }: { data: Array<{ date: string; count: number }>; label: string }) {
  const fmt = useFmt();
  const max = Math.max(1, ...data.map((d) => d.count));
  const W = 560, H = 160, pad = 24, bw = (W - pad) / data.length;
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 20}`} role="img" aria-label={`${label}: ${total} tasks completed in the last ${data.length} days`} className="h-auto w-full">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={W} y1={H - f * (H - 10)} y2={H - f * (H - 10)} className="stroke-border" strokeWidth={1} />
            <text x={pad - 6} y={H - f * (H - 10) + 4} textAnchor="end" className="fill-muted text-[10px]">{Math.round(max * f)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = (d.count / max) * (H - 10);
          return (
            <g key={d.date} role="img" aria-label={`${fmt(d.date)}: ${d.count} completed`}>
              <title>{`${fmt(d.date)}: ${d.count} completed`}</title>
              <rect x={pad + i * bw + 4} y={H - h} width={bw - 8} height={Math.max(h, d.count ? 2 : 0)} rx={3} className="fill-primary" />
              <text x={pad + i * bw + bw / 2} y={H + 14} textAnchor="middle" className="fill-muted text-[9px]">{d.date.slice(8)}</text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead><tr><th>Date</th><th>Completed</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.date}><td>{fmt(d.date)}</td><td>{d.count}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
