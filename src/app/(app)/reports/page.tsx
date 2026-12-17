"use client";
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar, Select, Table, Td, Th } from "@/components/ui";
import { toCsv } from "@/lib/csv";
import { downloadFile } from "@/lib/download";
import { memberReport, projectReport } from "@/lib/stats";
import { useApp } from "@/components/app/AppProvider";

export default function ReportsPage() {
  const { data, today } = useApp();
  const [project, setProject] = useState("");
  const rows = projectReport(data, today, project);
  const members = memberReport(data, today, project);
  const exportCsv = () => {
    const csv = toCsv([
      ["Project", "Key", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
      ...rows.map((r) => [r.name, r.key, r.total, r.done, r.pct, r.overdue, r.estimateHours, r.loggedHours]),
    ]);
    downloadFile("teamdesk-projects.csv", csv, "text/csv;charset=utf-8");
  };
  return (
    <>
      <PageHeader title="Reports" actions={<><Select aria-label="Filter by project" className="w-48" value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select><Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button></>} />
      {rows.length === 0 ? <EmptyState title="No data to report" description="Create a project to see reports." /> : (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Projects" />
            <Table aria-label="Per-project report">
              <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated (h)</Th><Th>Logged (h)</Th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.projectId}>
                    <Td className="font-medium">{r.name} <span className="text-muted">({r.key})</span></Td><Td>{r.total}</Td><Td>{r.done}</Td>
                    <Td className="w-48"><div className="flex items-center gap-2"><span className="w-10 text-[13px]">{r.pct}%</span><ProgressBar label={`${r.name} completion`} value={r.pct} /></div></Td>
                    <Td className={r.overdue ? "text-danger font-medium" : ""}>{r.overdue}</Td><Td>{r.estimateHours}</Td><Td>{r.loggedHours}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card>
            <CardHeader title="Members" description="Open tasks by priority and logged hours" />
            <Table aria-label="Per-member report">
              <thead><tr><Th>Member</Th><Th>Urgent</Th><Th>High</Th><Th>Medium</Th><Th>Low</Th><Th>Hours (7d)</Th><Th>Hours (30d)</Th></tr></thead>
              <tbody>
                {members.map((m) => <tr key={m.userId}><Td className="font-medium">{m.name}</Td><Td>{m.open.urgent}</Td><Td>{m.open.high}</Td><Td>{m.open.medium}</Td><Td>{m.open.low}</Td><Td>{m.hours7}</Td><Td>{m.hours30}</Td></tr>)}
              </tbody>
            </Table>
          </Card>
        </div>
      )}
    </>
  );
}
