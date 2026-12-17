import { formatDate } from "@/lib/dates";
import type { DateFormat } from "@/lib/types";

/** Accessible SVG bar chart: each bar has an aria-label and a visually-hidden table gives the text alternative. */
export function BarChart({ data, dateFormat }: { data: Array<{ date: string; count: number }>; dateFormat: DateFormat }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const W = 560, H = 160, pad = 24, bw = (W - pad * 2) / data.length;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="Tasks completed per day over the last 14 days" className="w-full">
        <line x1={pad} x2={W - pad} y1={H} y2={H} stroke="var(--border)" />
        {data.map((d, i) => {
          const h = (d.count / max) * (H - 20);
          const x = pad + i * bw + bw * 0.15;
          return (
            <g key={d.date}>
              <rect x={x} y={H - h} width={bw * 0.7} height={Math.max(h, d.count ? 2 : 0)} rx={3} fill="var(--primary)" aria-label={`${formatDate(d.date, dateFormat)}: ${d.count} completed`}>
                <title>{`${formatDate(d.date, dateFormat)}: ${d.count} completed`}</title>
              </rect>
              {d.count > 0 ? <text x={x + bw * 0.35} y={H - h - 4} textAnchor="middle" fontSize="10" fill="var(--muted)">{d.count}</text> : null}
              <text x={x + bw * 0.35} y={H + 14} textAnchor="middle" fontSize="9" fill="var(--muted)">{d.date.slice(8)}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">
        <table><caption>Tasks completed per day</caption><thead><tr><th>Date</th><th>Completed</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.date}><td>{formatDate(d.date, dateFormat)}</td><td>{d.count}</td></tr>)}</tbody></table>
      </figcaption>
    </figure>
  );
}
