"use client";
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { toCSV } from "@/lib/csv";
import { memberReport, projectReport, projectReportCSV } from "@/lib/stats";
import { useDB } from "@/components/app/context";

export default function ReportsPage() {
  const { data, today, now } = useDB();
  const [project, setProject] = useState("");
  const projects = data.projects.filter((p) => !project || p.id === project);
  const tasks = data.tasks.filter((t) => !project || t.projectId === project);
  const rows = projectReport(tasks, projects, today);
  const members = memberReport(tasks, data.users.filter((u) => !project || projects.some((p) => p.memberIds.includes(u.id))), now());
  const exportCsv = () => {
    const blob = new Blob([toCSV(projectReportCSV(rows))], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "teamdesk-projects.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageHeader title="Reports" actions={<>
        <Select aria-label="Filter by project" value={project} onChange={(e) => setProject(e.target.value)} className="w-48"><option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button>
      </>} />
      {rows.length === 0 ? <EmptyState title="No data" description="Create a project to see reports." /> : (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Projects" />
            <div className="p-3"><Table aria-label="Project report">
              <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated (h)</Th><Th>Logged (h)</Th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.projectId}><Td className="font-medium">{r.name} <span className="text-muted">({r.key})</span></Td><Td>{r.total}</Td><Td>{r.done}</Td><Td>{r.percent}%</Td><Td className={r.overdue ? "font-medium text-danger" : ""}>{r.overdue}</Td><Td>{r.estimateHours}</Td><Td>{r.loggedHours}</Td></tr>)}</tbody>
            </Table></div>
          </Card>
          <Card>
            <CardHeader title="Members" description="Open tasks by priority and logged hours" />
            <div className="p-3"><Table aria-label="Member report">
              <thead><tr><Th>Member</Th><Th>Urgent</Th><Th>High</Th><Th>Medium</Th><Th>Low</Th><Th>Logged 7d (h)</Th><Th>Logged 30d (h)</Th></tr></thead>
              <tbody>{members.map((m) => <tr key={m.userId}><Td className="font-medium">{m.name}</Td><Td>{m.open.urgent}</Td><Td>{m.open.high}</Td><Td>{m.open.medium}</Td><Td>{m.open.low}</Td><Td>{m.hours7}</Td><Td>{m.hours30}</Td></tr>)}</tbody>
            </Table></div>
          </Card>
        </div>
      )}
    </>
  );
}
