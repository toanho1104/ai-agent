"use client";
import { useRef, useState } from "react";
import { Button, Card, CardHeader, PageHeader } from "@/components/ui";
import { createSeedData } from "@/data/seed";
import { downloadFile } from "@/lib/download";
import { setState } from "@/lib/store";
import { validateImport, type ImportResult } from "@/lib/validate";
import { useApp } from "@/components/app/AppProvider";
import { todayISO } from "@/lib/clock";

export default function DataPage() {
  const { data, confirm, toast } = useApp();
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setResult(validateImport(await file.text()));
  }
  async function applyImport() {
    if (!result?.ok) return;
    if (!(await confirm({ title: "Replace all data", message: `This replaces everything with ${result.counts.users} users, ${result.counts.projects} projects and ${result.counts.tasks} tasks from ${fileName}.`, confirmLabel: "Replace data", danger: true }))) return;
    setState(result.data);
    setResult(null);
    if (input.current) input.current.value = "";
    toast({ message: "Data imported", tone: "success" });
  }
  async function reset() {
    if (!(await confirm({ title: "Reset to demo data", message: "All your changes will be lost and the demo data restored.", confirmLabel: "Reset", danger: true }))) return;
    setState(createSeedData());
    toast({ message: "Demo data restored", tone: "success" });
  }
  return (
    <>
      <PageHeader title="Data" description="Everything is stored in this browser" />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Export" description="Download all data as a JSON file" />
          <div className="p-5"><Button onClick={() => downloadFile(`teamdesk-${todayISO()}.json`, JSON.stringify(data, null, 2), "application/json")}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Replace all data from a TeamDesk JSON export" />
          <div className="flex flex-col gap-3 p-5">
            <label className="flex flex-col gap-1 text-[13px] font-medium">Choose a JSON file
              <input ref={input} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm font-normal" />
            </label>
            {result && !result.ok ? (
              <div role="alert" className="rounded-md bg-danger-bg p-3 text-[13px] text-danger">
                <p className="font-medium">This file can&apos;t be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ) : null}
            {result?.ok ? (
              <div className="rounded-md bg-info-bg p-3 text-[13px] text-info" role="status">
                <p className="font-medium">Preview: {fileName}</p>
                <p>{result.counts.users} users, {result.counts.projects} projects, {result.counts.tasks} tasks</p>
                <div className="mt-2 flex gap-2"><Button size="sm" variant="danger" onClick={applyImport}>Replace data…</Button><Button size="sm" variant="secondary" onClick={() => { setResult(null); if (input.current) input.current.value = ""; }}>Cancel</Button></div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Restore the demo data" />
          <div className="p-5"><Button variant="danger" onClick={reset}>Reset to demo data</Button></div>
        </Card>
      </div>
    </>
  );
}
