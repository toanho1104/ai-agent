import { Card, CardHeader } from "@/components/ui";
import { weeklyDigest } from "@/lib/reports/digest";
import type { AppData, ISODate } from "@/lib/types";

/** Preview of the weekly digest e-mail. */
export function DigestCard({ data, today }: { data: AppData; today: ISODate }) {
  return (
    <Card data-testid="digest-card">
      <CardHeader title="Weekly digest" description="What the Monday e-mail will say" />
      <ul className="space-y-1 p-5 text-sm">
        {weeklyDigest(data, today).map((line) => <li key={line} data-testid="digest-line">{line}</li>)}
      </ul>
    </Card>
  );
}
