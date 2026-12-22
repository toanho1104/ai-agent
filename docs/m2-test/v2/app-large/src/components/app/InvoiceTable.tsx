import { Table, Td, Th } from "@/components/ui";
import { invoiceLines, invoiceTotal } from "@/lib/billing";
import { money } from "@/lib/format";
import { formatHours } from "@/lib/format/numbers";
import type { AppData, Project } from "@/lib/types";

/** Invoice of one project: a line per person and the total. */
export function InvoiceTable({ data, project }: { data: AppData; project: Project }) {
  const lines = invoiceLines(data, project.id);
  if (lines.length === 0) return <p className="p-5 text-[13px] text-muted">Nothing to invoice yet.</p>;
  return (
    <Table>
      <thead><tr><Th>Person</Th><Th>Hours</Th><Th>Amount</Th></tr></thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.userId} data-testid="invoice-line"><Td>{l.name}</Td><Td>{formatHours(l.hours)}</Td><Td>{money(l.amount)}</Td></tr>
        ))}
        <tr className="font-medium"><Td>Total</Td><Td /><Td data-testid="invoice-total">{money(invoiceTotal(lines))}</Td></tr>
      </tbody>
    </Table>
  );
}
