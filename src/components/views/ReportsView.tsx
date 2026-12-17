"use client";
import { useState } from "react";
import { Button, ColorDot, EmptyState, Field, PageHeader, Select, Table, Td, Th, Avatar } from "@/components/ui";
import { now } from "@/lib/clock";
import { toCsv } from "@/lib/csv";
import { download } from "@/lib/download";
import { memberStats, projectStats } from "@/lib/stats";
import { useAppData } from "@/lib/store";
import type { Priority } from "@/lib/types";

const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];
const h = (n: number) => (Math.round(n * 10) / 10).toString();

export function ReportsView() {
  const data = useAppData()!;
  const [projectId, setProjectId] = useState("");
  const pid = projectId || undefined;
  const projects = projectStats(data, pid);
  const members = memberStats(data, pid, now());
  const exportCsv = () =>
    download("teamdesk-projects.csv", toCsv([
      ["Project", "Total", "Done", "Completion %", "Overdue", "Estimated hours", "Logged hours"],
      ...projects.map((r) => [r.project.name, r.total, r.done, r.pct, r.overdue, h(r.estimateHours), h(r.loggedHours)]),
    ]), "text/csv");

  return (
    <>
      <PageHeader title="Reports" actions={<Button variant="secondary" onClick={exportCsv} disabled={projects.length === 0}>Export CSV</Button>} />
      <div className="mb-4 max-w-xs">
        <Field label="Project">{(p) => (
          <Select {...p} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">All projects</option>
            {data.projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
          </Select>
        )}</Field>
      </div>
      <h2 className="mb-2 text-[15px] font-semibold">Projects</h2>
      {projects.length === 0 ? <EmptyState title="No projects" description="Create a project to see reports." /> : (
        <Table>
          <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated h</Th><Th>Logged h</Th></tr></thead>
          <tbody>{projects.map((r) => (
            <tr key={r.project.id}>
              <Td><span className="inline-flex items-center gap-2"><ColorDot color={r.project.color} />{r.project.name}</span></Td>
              <Td>{r.total}</Td><Td>{r.done}</Td><Td>{r.pct}%</Td><Td>{r.overdue}</Td><Td>{h(r.estimateHours)}</Td><Td>{h(r.loggedHours)}</Td>
            </tr>
          ))}</tbody>
        </Table>
      )}
      <h2 className="mb-2 mt-8 text-[15px] font-semibold">Members</h2>
      {members.length === 0 ? <EmptyState title="No members" /> : (
        <Table>
          <thead><tr><Th>Member</Th>{PRIORITIES.map((p) => <Th key={p}>Open {p}</Th>)}<Th>Logged 7 days (h)</Th><Th>Logged 30 days (h)</Th></tr></thead>
          <tbody>{members.map((r) => (
            <tr key={r.user.id}>
              <Td><span className="inline-flex items-center gap-2"><Avatar name={r.user.name} color={r.user.color} size={24} />{r.user.name}</span></Td>
              {PRIORITIES.map((p) => <Td key={p}>{r.openByPriority[p]}</Td>)}
              <Td>{h(r.hours7)}</Td><Td>{h(r.hours30)}</Td>
            </tr>
          ))}</tbody>
        </Table>
      )}
    </>
  );
}
