import { PersonChip } from "@/components/app/PersonChip";
import { Badge, Table, Td, Th } from "@/components/ui";
import { directoryRows } from "@/lib/people/directory";
import type { AppData } from "@/lib/types";

/** The team directory: person, role, e-mail, rate and number of projects. */
export function TeamTable({ data }: { data: AppData }) {
  const rows = directoryRows(data);
  return (
    <Table>
      <thead><tr><Th>Person</Th><Th>Role</Th><Th>E-mail</Th><Th>Rate</Th><Th>Projects</Th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} data-testid="team-row">
            <Td><PersonChip user={data.users.find((u) => u.id === r.id)} /></Td>
            <Td><Badge tone={r.role === "Owner" ? "primary" : "neutral"}>{r.role}</Badge></Td>
            <Td className="text-muted">{r.email}</Td>
            <Td data-testid="team-rate">${r.rate}/h</Td>
            <Td>{r.projects}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
