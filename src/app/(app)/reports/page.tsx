"use client";
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { useApp } from "@/components/AppContext";
import { now } from "@/lib/clock";
import { toCsv } from "@/lib/csv";
import { memberReport, projectReport, projectReportCsv } from "@/lib/stats";

export default function ReportsPage() {
  const app = useApp();
  const [project, setProject] = useState("");
  const rows = projectReport(app.data, app.today, project || undefined);
  const members = memberReport(app.data, now(), project || undefined);

  function exportCsv() {
    const blob = new Blob([toCsv(projectReportCsv(rows))], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "teamdesk-project-report.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader title="Reports" description="Progress and time across projects and members." actions={<><Select aria-label="Filter by project" value={project} onChange={(e) => setProject(e.target.value)} className="w-52"><option value="">All projects</option>{app.data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select><Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button></>} />
      <Card className="mb-6">
        <CardHeader title="Projects" />
        <div className="p-5">
          {rows.length === 0 ? <EmptyState title="No projects" /> : (
            <Table>
              <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated (h)</Th><Th>Logged (h)</Th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.projectId}><Td>{r.name} <span className="font-mono text-xs text-muted">{r.key}</span></Td><Td>{r.total}</Td><Td>{r.done}</Td><Td>{r.pct}%</Td><Td className={r.overdue ? "text-danger" : ""}>{r.overdue}</Td><Td>{r.estimateHours}</Td><Td>{r.loggedHours}</Td></tr>)}</tbody>
            </Table>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Members" description="Open tasks by priority and logged hours" />
        <div className="p-5">
          <Table>
            <thead><tr><Th>Member</Th><Th>Urgent</Th><Th>High</Th><Th>Medium</Th><Th>Low</Th><Th>Logged 7d (h)</Th><Th>Logged 30d (h)</Th></tr></thead>
            <tbody>{members.map((m) => <tr key={m.userId}><Td>{m.name}</Td><Td>{m.open.urgent}</Td><Td>{m.open.high}</Td><Td>{m.open.medium}</Td><Td>{m.open.low}</Td><Td>{m.hours7}</Td><Td>{m.hours30}</Td></tr>)}</tbody>
          </Table>
        </div>
      </Card>
    </>
  );
}
