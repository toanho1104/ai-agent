"use client";
import { BudgetCard } from "@/components/app/BudgetCard";
import { InvoiceTable } from "@/components/app/InvoiceTable";
import { Loaded } from "@/components/app/Loaded";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { invoiceNumber } from "@/lib/billing";
import { todayISO } from "@/lib/clock";

export default function BillingPage() {
  const today = todayISO();
  return (
    <>
      <PageHeader title="Billing" description="Budgets and this month's invoices" />
      <Loaded>
        {(data) => (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              {data.projects.filter((p) => p.status === "active").map((p) => <BudgetCard key={p.id} data={data} project={p} />)}
            </div>
            {data.projects.filter((p) => p.status === "active").map((p) => (
              <Card key={p.id} data-testid="invoice-card">
                <CardHeader title={p.name} description={invoiceNumber(p, today)} />
                <InvoiceTable data={data} project={p} />
              </Card>
            ))}
          </div>
        )}
      </Loaded>
    </>
  );
}
