"use client";
import Link from "next/link";
import { Card } from "@/components/ui";
import { dashboardKpis } from "@/lib/stats";
import { useFmt, useLoaded } from "@/store/hooks";

export function KpiCards() {
  const d = useLoaded();
  const { today } = useFmt();
  const k = dashboardKpis(d, today);
  const items = [
    { label: "Open tasks", value: k.open, href: "/tasks?status=todo,in_progress,review", tone: "text-text" },
    { label: "Overdue tasks", value: k.overdue, href: "/tasks?due=overdue", tone: k.overdue > 0 ? "text-danger" : "text-text" },
    { label: "Done in last 7 days", value: k.doneLast7, href: "/tasks?status=done&completed=7d", tone: "text-success" },
    { label: "Active projects", value: k.activeProjects, href: "/projects", tone: "text-text" },
  ];
  return (
    <ul aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((i) => (
        <li key={i.label}>
          <Link href={i.href} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Card className="p-5 transition-colors hover:bg-surface-2">
              <p className="text-[13px] text-muted">{i.label}</p>
              <p className={`mt-1 text-3xl font-semibold tabular-nums ${i.tone}`}>{i.value}</p>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
