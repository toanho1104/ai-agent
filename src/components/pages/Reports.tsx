"use client";
import { useState } from "react";
import { useData, useToday } from "@/components/app/AppProvider";
import { Button, Card, CardHeader, EmptyState, Field, PageHeader, ProgressBar, Select, Table, Td, Th } from "@/components/ui";
import { toCSV } from "@/lib/csv";
import { now } from "@/lib/dates";
import { PRIORITIES, PRIORITY_LABEL } from "@/lib/constants";
import { memberReport, projectReport, projectReportRows } from "@/lib/stats";

export function Reports() {
  const data = useData();
  const today = useToday();
  const [project, setProject] = useState("");
  const rows = projectReport(data, today, project);
  const members = memberReport(data, now(), project);
  function exportCsv() {
    const blob = new Blob([toCSV(projectReportRows(rows))], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `teamdesk-projects-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeader title="Reports" actions={<Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button>} />
      <div className="mb-4"><Field label="Project" className="w-60">{(p) => <Select {...p} value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>}</Field></div>
      <Card className="mb-6">
        <CardHeader title="By project" />
        {rows.length === 0 ? <div className="p-5"><EmptyState title="No projects" /></div> : (
          <Table aria-label="Project report">
            <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th className="w-40">Completion</Th><Th>Overdue</Th><Th>Estimated h</Th><Th>Logged h</Th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.projectId}>
                  <Td className="font-medium">{r.name} <span className="font-mono text-xs text-muted">{r.key}</span></Td><Td>{r.total}</Td><Td>{r.done}</Td>
                  <Td><div className="flex items-center gap-2"><div className="w-20"><ProgressBar value={r.pct} label={`${r.name} completion`} /></div><span className="text-xs">{r.pct}%</span></div></Td>
                  <Td className={r.overdue ? "font-medium text-danger" : ""}>{r.overdue}</Td><Td>{r.estimatedHours}</Td><Td>{r.loggedHours}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <Card>
        <CardHeader title="By member" description="Open tasks by priority and logged hours" />
        <Table aria-label="Member report">
          <thead><tr><Th>Member</Th>{PRIORITIES.map((p) => <Th key={p}>{PRIORITY_LABEL[p]}</Th>)}<Th>Hours (7d)</Th><Th>Hours (30d)</Th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.userId}><Td className="font-medium">{m.name}</Td>{PRIORITIES.map((p) => <Td key={p}>{m.open[p]}</Td>)}<Td>{m.hours7}</Td><Td>{m.hours30}</Td></tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
