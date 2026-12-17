"use client";
import { useState } from "react";
import { useApp } from "@/components/app/context";
import { Avatar, Button, Card, CardHeader, EmptyState, PageHeader, ProgressBar, Select, Table, Td, Th } from "@/components/ui";
import { memberStats, projectStats, projectStatsCsv } from "@/lib/stats";

export default function Reports() {
  const { data, today, now } = useApp();
  const [project, setProject] = useState("");
  const projects = data.projects.filter((p) => !project || p.id === project);
  const tasks = data.tasks.filter((t) => !project || t.projectId === project);
  const ps = projectStats(projects, tasks, today);
  const users = data.users.filter((u) => !project || data.projects.find((p) => p.id === project)?.memberIds.includes(u.id));
  const ms = memberStats(users, tasks, now());
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([projectStatsCsv(ps)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "teamdesk-projects.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageHeader title="Reports" actions={<>
        <Select aria-label="Filter by project" className="w-48" value={project} onChange={(e) => setProject(e.target.value)}><option value="">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Button variant="secondary" onClick={exportCsv} disabled={ps.length === 0}>Export CSV</Button>
      </>} />
      {ps.length === 0 ? <EmptyState title="No data" /> : (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="By project" />
            <div className="p-5">
              <Table>
                <thead><tr><Th>Project</Th><Th>Total</Th><Th>Done</Th><Th>Completion</Th><Th>Overdue</Th><Th>Estimated (h)</Th><Th>Logged (h)</Th></tr></thead>
                <tbody>{ps.map((s) => (
                  <tr key={s.project.id}>
                    <Td className="font-medium">{s.project.name}</Td><Td>{s.total}</Td><Td>{s.done}</Td>
                    <Td><div className="flex items-center gap-2"><div className="w-24"><ProgressBar value={s.pct} label={`${s.project.name} completion`} /></div>{s.pct}%</div></Td>
                    <Td className={s.overdue ? "text-danger" : ""}>{s.overdue}</Td><Td>{s.estimateH}</Td><Td>{s.loggedH}</Td>
                  </tr>))}</tbody>
              </Table>
            </div>
          </Card>
          <Card>
            <CardHeader title="By member" description="Open tasks by priority, and hours logged" />
            <div className="p-5">
              <Table>
                <thead><tr><Th>Member</Th><Th>Urgent</Th><Th>High</Th><Th>Medium</Th><Th>Low</Th><Th>Logged 7d (h)</Th><Th>Logged 30d (h)</Th></tr></thead>
                <tbody>{ms.map((m) => (
                  <tr key={m.user.id}>
                    <Td><span className="flex items-center gap-2"><Avatar name={m.user.name} color={m.user.color} size={22} />{m.user.name}</span></Td>
                    <Td>{m.open.urgent}</Td><Td>{m.open.high}</Td><Td>{m.open.medium}</Td><Td>{m.open.low}</Td><Td>{m.logged7}</Td><Td>{m.logged30}</Td>
                  </tr>))}</tbody>
              </Table>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
