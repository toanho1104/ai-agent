"use client";
import { useMemo, useState } from "react";
import { Button, Card, CardHeader, EmptyState, Field, PageHeader, ProgressBar, Select, Table, Td, Th } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { toCsv } from "@/lib/csv";
import { now } from "@/lib/clock";
import { PRIORITIES, PRIORITY_LABEL } from "@/lib/filters";
import { memberReport, projectReport, projectReportCsv } from "@/lib/stats";
import { downloadFile } from "@/lib/download";

export default function ReportsPage() {
  const { data, today } = useApp();
  const [project, setProject] = useState("");
  const rows = useMemo(() => projectReport(data, today, project), [data, today, project]);
  const members = useMemo(() => memberReport(data, today, now(), project), [data, today, project]);

  return (
    <>
      <PageHeader title="Reports" description="Progress and time across projects." actions={<Button variant="secondary" onClick={() => downloadFile("teamdesk-projects.csv", toCsv(projectReportCsv(rows)), "text/csv")} disabled={rows.length === 0}>Export CSV</Button>} />
      <div className="mb-4 max-w-xs"><Field label="Project">{(p) => <Select {...p} value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}</Select>}</Field></div>
      <div className="space-y-6">
        <Card>
          <CardHeader title="By project" />
          {rows.length === 0 ? <div className="p-5"><EmptyState title="No projects" /></div> : (
            <Table className="border-0">
              <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated (h)</Th><Th>Logged (h)</Th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.projectId}>
                    <Td className="font-medium">{r.name} <span className="font-mono text-xs text-muted">{r.key}</span></Td>
                    <Td>{r.total}</Td><Td>{r.done}</Td>
                    <Td><span className="flex min-w-32 items-center gap-2"><span className="w-10 text-right">{r.completion}%</span><span className="flex-1"><ProgressBar value={r.completion} label={`${r.name} completion`} /></span></span></Td>
                    <Td className={r.overdue ? "text-danger" : undefined}>{r.overdue}</Td>
                    <Td>{r.estimatedHours}</Td><Td>{r.loggedHours}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="By member" description="Open tasks by priority and logged hours" />
          <Table className="border-0">
            <thead><tr><Th>Member</Th>{PRIORITIES.map((p) => <Th key={p}>{PRIORITY_LABEL[p]}</Th>)}<Th>Open total</Th><Th>Hours (7d)</Th><Th>Hours (30d)</Th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.userId}>
                  <Td className="font-medium">{m.name}</Td>
                  {PRIORITIES.map((p) => <Td key={p}>{m.open[p]}</Td>)}
                  <Td>{m.openTotal}</Td><Td>{m.hours7}</Td><Td>{m.hours30}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
