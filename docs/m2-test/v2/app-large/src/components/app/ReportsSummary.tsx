import { Card } from "@/components/ui";
import { Stat } from "@/components/ui/Stat";
import { METRIC_LABEL, metricValue, type MetricKey } from "@/lib/reports/registry";
import type { AppData } from "@/lib/types";

const UNIT: Record<MetricKey, string> = { cycle: " d", throughput: "", wip: "" };
const KEYS: MetricKey[] = ["cycle", "throughput", "wip"];

/** Headline numbers of the reports page. */
export function ReportsSummary({ data }: { data: AppData }) {
  return (
    <Card className="grid gap-6 p-5 sm:grid-cols-3">
      {KEYS.map((k) => <Stat key={k} label={METRIC_LABEL[k]} value={<span data-testid={`metric-${k}`}>{metricValue(k, data)}{UNIT[k]}</span>} />)}
    </Card>
  );
}
