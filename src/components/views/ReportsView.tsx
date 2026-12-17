"use client";
import { useState } from "react";
import { PRIORITIES, PRIORITY_LABEL } from "@/components/task/shared";
import { Button, EmptyState, PageHeader, ProgressBar, Select, Table, Td, Th } from "@/components/ui";
import { now } from "@/lib/clock";
import { memberReport, projectReport, reportCsv } from "@/lib/stats";
import { useLoaded } from "@/store/hooks";

export function ReportsView() {
  const d = useLoaded();
  const [project, setProject] = useState("");
  const projects = projectReport(d, project);
  const members = memberReport(d, project, now());

  const exportCsv = () => {
    const blob = new Blob([reportCsv(projects)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "teamdesk-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Progress and time by project and member"
        actions={<Button variant="secondary" onClick={exportCsv} disabled={projects.length === 0}>Export CSV</Button>}
      />
      <div className="mb-4">
        <Select aria-label="Filter by project" value={project} onChange={(e) => setProject(e.target.value)} className="h-9 w-56">
          <option value="">All projects</option>
          {d.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>

      <section aria-labelledby="report-projects" className="mb-8">
        <h2 id="report-projects" className="mb-2 text-[15px] font-semibold">By project</h2>
        {projects.length === 0 ? (
          <EmptyState title="No projects to report on" description="Create a project to see its numbers here." />
        ) : (
          <Table aria-labelledby="report-projects">
            <thead>
              <tr>
                <Th>Project</Th><Th className="text-right">Total</Th><Th className="text-right">Done</Th>
                <Th className="w-48">Completion</Th><Th className="text-right">Overdue</Th>
                <Th className="text-right">Estimated h</Th><Th className="text-right">Logged h</Th>
              </tr>
            </thead>
            <tbody>
              {projects.map((r) => (
                <tr key={r.project.id}>
                  <Td className="font-medium">{r.project.name}</Td>
                  <Td className="text-right">{r.total}</Td>
                  <Td className="text-right">{r.done}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <div className="flex-1"><ProgressBar value={r.pct} label={`${r.project.name} completion`} /></div>
                      <span className="w-10 text-right text-[13px]">{r.pct}%</span>
                    </div>
                  </Td>
                  <Td className={r.overdue > 0 ? "text-right text-danger" : "text-right"}>{r.overdue}</Td>
                  <Td className="text-right">{r.estimateHours}</Td>
                  <Td className="text-right">{r.loggedHours}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      <section aria-labelledby="report-members">
        <h2 id="report-members" className="mb-2 text-[15px] font-semibold">By member</h2>
        {members.length === 0 ? (
          <EmptyState title="No members" description="Add team members to see their workload." />
        ) : (
          <Table aria-labelledby="report-members">
            <thead>
              <tr>
                <Th>Member</Th>
                {PRIORITIES.map((p) => <Th key={p} className="text-right">Open {PRIORITY_LABEL[p]}</Th>)}
                <Th className="text-right">Hours (7 days)</Th><Th className="text-right">Hours (30 days)</Th>
              </tr>
            </thead>
            <tbody>
              {members.map((r) => (
                <tr key={r.user.id}>
                  <Td className="font-medium">{r.user.name}</Td>
                  {PRIORITIES.map((p) => <Td key={p} className="text-right">{r.open[p]}</Td>)}
                  <Td className="text-right">{r.hours7}</Td>
                  <Td className="text-right">{r.hours30}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
    </div>
  );
}
