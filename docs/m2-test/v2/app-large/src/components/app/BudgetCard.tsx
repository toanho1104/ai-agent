import { Badge, Card, CardHeader, ProgressBar } from "@/components/ui";
import { budgetLeft, budgetUsed } from "@/lib/billing/budget";
import { formatMoney } from "@/lib/format/money";
import type { AppData, Project } from "@/lib/types";

const WATCH_AT = 80;

function budgetState(used: number): "ok" | "watch" | "over" {
  if (used > 100) return "over";
  return used >= WATCH_AT ? "watch" : "ok";
}

const STATE_TONE = { ok: "success", watch: "warning", over: "danger" } as const;
const STATE_TEXT = { ok: "On budget", watch: "Watch", over: "Over budget" } as const;

/** Budget of one project: share used, state badge and money left. */
export function BudgetCard({ data, project }: { data: AppData; project: Project }) {
  const used = budgetUsed(data, project.id);
  const state = budgetState(used);
  return (
    <Card data-testid="budget-card" data-state={state}>
      <CardHeader title={project.name} description={`${formatMoney(Math.round(budgetLeft(data, project.id) * 100))} left`} actions={<Badge tone={STATE_TONE[state]}>{STATE_TEXT[state]}</Badge>} />
      <div className="p-5"><ProgressBar value={used} label={`Budget used by ${project.name}`} /></div>
    </Card>
  );
}
