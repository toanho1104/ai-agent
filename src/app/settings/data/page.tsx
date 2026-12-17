"use client";
import { useRef, useState } from "react";
import { Button, Card, CardHeader, PageHeader, useToast } from "@/components/ui";
import { createSeedData } from "@/data/seed";
import { parseImport, type ImportResult } from "@/lib/importData";
import { replaceData } from "@/lib/store";
import { useDB, useUI } from "@/components/app/context";

export default function DataPage() {
  const { data } = useDB();
  const ui = useUI();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "teamdesk-data.json"; a.click();
    URL.revokeObjectURL(url);
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setFileName(f.name);
    setResult(parseImport(await f.text()));
    if (fileRef.current) fileRef.current.value = "";
  };
  const doImport = async () => {
    if (!result?.ok) return;
    if (await ui.confirm({ title: "Replace all data", message: `Replace everything with ${result.counts.users} users, ${result.counts.projects} projects and ${result.counts.tasks} tasks? This cannot be undone.`, confirmLabel: "Replace data", danger: true })) {
      replaceData(result.data); setResult(null); toast({ message: "Data imported", tone: "success" });
    }
  };
  const reset = async () => {
    if (await ui.confirm({ title: "Reset to demo data", message: "All your changes will be replaced with the demo data.", confirmLabel: "Reset", danger: true })) {
      replaceData(createSeedData()); setResult(null); toast({ message: "Demo data restored", tone: "success" });
    }
  };
  return (
    <>
      <PageHeader title="Data" description="Everything is stored in this browser" />
      <div className="space-y-6">
        <Card><CardHeader title="Export" description="Download all data as JSON" actions={<Button onClick={exportJson}>Export JSON</Button>} /></Card>
        <Card>
          <CardHeader title="Import" description="Replace all data from a previously exported file" />
          <div className="space-y-3 p-5">
            <label className="text-[13px] font-medium" htmlFor="import-file">JSON file</label>
            <input id="import-file" ref={fileRef} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} className="block text-sm" />
            {result && !result.ok ? (
              <div role="alert" className="rounded-md bg-danger-bg p-3 text-[13px] text-danger">
                <p className="font-medium">{fileName} can&apos;t be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ) : null}
            {result?.ok ? (
              <div className="rounded-md bg-success-bg p-3 text-[13px] text-success">
                <p className="font-medium">{fileName} is valid. Preview:</p>
                <p>{result.counts.users} users · {result.counts.projects} projects · {result.counts.tasks} tasks</p>
                <div className="mt-2 flex gap-2"><Button size="sm" onClick={doImport}>Import and replace</Button><Button size="sm" variant="secondary" onClick={() => setResult(null)}>Cancel</Button></div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card><CardHeader title="Reset" description="Restore the demo data" actions={<Button variant="danger" onClick={reset}>Reset to demo data</Button>} /></Card>
      </div>
    </>
  );
}
