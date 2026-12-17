"use client";
import { useRef, useState } from "react";
import { Button, Card, CardHeader, PageHeader, useToast } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";
import { downloadFile } from "@/lib/download";
import { parseImport, type ImportResult } from "@/lib/importData";
import { toISODate } from "@/lib/dates";
import { now } from "@/lib/clock";

export default function DataPage() {
  const { data, actions } = useApp();
  const { confirm } = useUi();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<(ImportResult & { fileName: string }) | null>(null);

  const exportJson = () => downloadFile(`teamdesk-${toISODate(now())}.json`, JSON.stringify(data, null, 2), "application/json");

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setResult({ ...parseImport(text), fileName: file.name });
    if (fileRef.current) fileRef.current.value = "";
  };
  const applyImport = async () => {
    if (!result?.ok) return;
    const ok = await confirm({ title: "Replace all data", message: `This replaces everything with ${result.summary.users} users, ${result.summary.projects} projects and ${result.summary.tasks} tasks. This cannot be undone.`, confirmLabel: "Replace data" });
    if (!ok) return;
    actions.replaceData(result.data);
    setResult(null);
    toast({ message: "Data imported", tone: "success" });
  };
  const reset = async () => {
    if (await confirm({ title: "Reset to demo data", message: "All your changes will be replaced with the demo data. This cannot be undone.", confirmLabel: "Reset" })) {
      actions.resetData();
      toast({ message: "Demo data restored", tone: "success" });
    }
  };

  return (
    <>
      <PageHeader title="Data" description="Everything is stored in this browser. Export a backup or move it elsewhere." />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Export" description="Download all data as a JSON file." />
          <div className="p-5"><Button onClick={exportJson}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Replace all data with a previously exported JSON file." />
          <div className="space-y-4 p-5">
            <div>
              <label htmlFor="import-file" className="mb-1 block text-[13px] font-medium">JSON file</label>
              <input id="import-file" ref={fileRef} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} className="block text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm file:text-text" />
            </div>
            {result && !result.ok ? (
              <div role="alert" className="rounded-md bg-danger-bg p-3 text-[13px] text-danger">
                <p className="font-medium">{result.fileName} can&apos;t be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ) : null}
            {result?.ok ? (
              <div className="rounded-md bg-surface-2 p-3 text-[13px]">
                <p className="font-medium">Preview of {result.fileName}</p>
                <p className="mt-1">{result.summary.users} users · {result.summary.projects} projects · {result.summary.tasks} tasks</p>
                <div className="mt-3 flex gap-2"><Button variant="danger" onClick={applyImport}>Replace data…</Button><Button variant="secondary" onClick={() => setResult(null)}>Cancel</Button></div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Restore the original demo data." />
          <div className="p-5"><Button variant="danger" onClick={reset}>Reset to demo data</Button></div>
        </Card>
      </div>
    </>
  );
}
