import { Card, CardHeader, ProgressBar } from "@/components/ui";
import { capacityRows } from "@/lib/people/capacity";
import type { AppData } from "@/lib/types";

function loadState(load: number): "ok" | "busy" | "over" {
  if (load > 1) return "over";
  return load > 0.85 ? "busy" : "ok";
}

const STATE_CLASS = { ok: "text-muted", busy: "text-warning", over: "text-danger" } as const;

/** Who is how busy: one row per person with a bar and a percentage. */
export function CapacityCard({ data }: { data: AppData }) {
  return (
    <Card>
      <CardHeader title="Capacity" description="Assigned hours against what one person can carry" />
      <ul className="space-y-3 p-5">
        {capacityRows(data).map((row) => {
          const state = loadState(row.load);
          return (
            <li key={row.user.id} data-testid="capacity-row" data-state={state} className="grid grid-cols-[10rem_1fr_3rem] items-center gap-3 text-sm">
              <span>{row.user.name}</span>
              <ProgressBar value={row.load * 100} label={`Load of ${row.user.name}`} />
              <span data-testid="capacity-pct" className={STATE_CLASS[state]}>{Math.round(row.load * 100)}%</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
