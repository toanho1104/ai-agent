"use client";
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { now, todayISO } from "@/lib/clock";
import { toCSV } from "@/lib/csv";
import { memberReport, projectReport, projectReportCSVRows } from "@/lib/stats";
import { useDB } from "@/lib/store";

export default function ReportsPage() {
  const d = useDB();
  const [project, setProject] = useState("");
  const rows = projectReport(d, project, todayISO());
  const members = memberReport(d, project, now());

  const exportCsv = () => {
    const blob = new Blob([toCSV(projectReportCSVRows(rows))], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "teamdesk-projects-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="Reports"
        description="Progress and time across projects and members."
        actions={
          <>
            <Select aria-label="Filter by project" className="w-48!" value={project} onChange={(e) => setProject(e.target.value)}>
              <option value="">All projects</option>
              {d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button>
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Projects" />
          {rows.length === 0 ? <div className="p-5"><EmptyState title="No projects" /></div> : (
            <Table className="border-0">
              <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated</Th><Th>Logged</Th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.projectId}>
                    <Td className="font-medium">{r.name} <span className="text-muted">({r.key})</span></Td>
                    <Td>{r.total}</Td><Td>{r.done}</Td><Td>{r.pct}%</Td>
                    <Td className={r.overdue ? "text-danger" : ""}>{r.overdue}</Td>
                    <Td>{r.estimateHours}h</Td><Td>{r.loggedHours}h</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="Members" description="Open tasks by priority and logged hours" />
          <Table className="border-0">
            <thead><tr><Th>Member</Th><Th>Urgent</Th><Th>High</Th><Th>Medium</Th><Th>Low</Th><Th>Open total</Th><Th>Hours (7d)</Th><Th>Hours (30d)</Th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.userId}>
                  <Td className="font-medium">{m.name}</Td>
                  <Td>{m.open.urgent}</Td><Td>{m.open.high}</Td><Td>{m.open.medium}</Td><Td>{m.open.low}</Td>
                  <Td>{m.openTotal}</Td><Td>{m.hours7}h</Td><Td>{m.hours30}h</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
