"use client";
import { useRef, useState, type ChangeEvent } from "react";
import { Button, Card, CardHeader, PageHeader } from "@/components/ui";
import { SettingsNav } from "@/components/settings/SettingsNav";
import { useUI } from "@/components/ui-state";
import { parseImport, type ImportResult } from "@/lib/validate";
import { useActions } from "@/store/actions";
import { useFmt, useLoaded } from "@/store/hooks";

export function DataView() {
  const d = useLoaded();
  const { today } = useFmt();
  const actions = useActions();
  const ui = useUI();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `teamdesk-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setResult({ ok: false, errors: ["The file could not be read."] });
      return;
    }
    setResult(parseImport(text));
  };

  const clearImport = () => {
    setResult(null);
    setFileName("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const replace = async () => {
    if (!result?.ok) return;
    const ok = await ui.confirm({
      title: "Replace all data?",
      message: `This replaces everything with ${result.counts.users} users, ${result.counts.projects} projects and ${result.counts.tasks} tasks from ${fileName}. Current data will be lost.`,
      confirmLabel: "Replace data",
      tone: "danger",
    });
    if (!ok) return;
    actions.importData(result.data);
    clearImport();
  };

  const reset = async () => {
    const ok = await ui.confirm({
      title: "Reset to demo data?",
      message: "All your projects, tasks and settings will be replaced with the demo data. This cannot be undone.",
      confirmLabel: "Reset data",
      tone: "danger",
    });
    if (!ok) return;
    actions.resetData();
    clearImport();
  };

  return (
    <div>
      <PageHeader title="Data" description="Back up, restore or reset your workspace" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Export" description="Download everything as a JSON file" />
          <div className="px-5 py-4"><Button onClick={exportJson}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Load a previously exported JSON file. Invalid files change nothing." />
          <div className="grid gap-3 px-5 py-4">
            <label className="flex flex-col gap-1 text-[13px] font-medium">
              Import JSON file
              <input ref={fileRef} type="file" accept="application/json" onChange={onFile} className="text-sm font-normal text-text" />
            </label>
            <div role="alert">
              {result && !result.ok ? (
                <div className="rounded-md border border-danger px-3 py-2 text-sm text-danger">
                  <p className="font-medium">Import failed. No data was changed.</p>
                  <ul className="mt-1 list-disc pl-5">
                    {result.errors.map((er, i) => <li key={i}>{er}</li>)}
                  </ul>
                </div>
              ) : null}
            </div>
            {result?.ok ? (
              <div className="rounded-md border border-border bg-surface-2 px-3 py-3 text-sm">
                <p className="font-medium">Ready to import</p>
                <p className="mt-1 text-muted">
                  {result.counts.users} users, {result.counts.projects} projects, {result.counts.tasks} tasks
                </p>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" onClick={replace}>Replace data</Button>
                  <Button variant="secondary" onClick={clearImport}>Cancel</Button>
                </div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Discard your data and restore the demo workspace" />
          <div className="px-5 py-4"><Button variant="danger" onClick={reset}>Reset to demo data</Button></div>
        </Card>
      </div>
    </div>
  );
}
