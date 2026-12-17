"use client";
import { useState } from "react";
import { Button, Card, CardHeader, ConfirmDialog, Field, Input, PageHeader, useToast } from "@/components/ui";
import { SettingsNav } from "./SettingsNav";
import { download } from "@/lib/download";
import { validateImport, type ImportResult } from "@/lib/importData";
import { getData, replaceData, resetToSeed } from "@/lib/store";

export function DataView() {
  const toast = useToast();
  const [result, setResult] = useState<ImportResult | null>(null);
  const [confirm, setConfirm] = useState<"import" | "reset" | null>(null);

  const onFile = async (f: File | undefined) => {
    setResult(f ? validateImport(await f.text()) : null);
  };

  return (
    <>
      <PageHeader title="Data" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Export" description="Download all your data as a JSON backup." />
          <div className="p-5"><Button onClick={() => download("teamdesk-backup.json", JSON.stringify(getData(), null, 2), "application/json")}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Replace all current data with a backup file." />
          <div className="flex flex-col gap-4 p-5">
            <Field label="Backup file (.json)">{(p) => <Input {...p} type="file" accept=".json,application/json" onChange={(e) => void onFile(e.target.files?.[0])} />}</Field>
            {result && !result.ok && (
              <div role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger">
                <p className="font-medium">This file cannot be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            )}
            {result?.ok && (
              <div className="rounded-md bg-surface-2 p-3 text-sm">
                <p className="font-medium">Ready to import</p>
                <p className="text-muted">{result.counts.users} users, {result.counts.projects} projects, {result.counts.tasks} tasks</p>
                <div className="mt-3"><Button variant="danger" onClick={() => setConfirm("import")}>Replace data</Button></div>
              </div>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Discard everything and restore the demo data." />
          <div className="p-5"><Button variant="danger" onClick={() => setConfirm("reset")}>Reset to demo data</Button></div>
        </Card>
      </div>
      <ConfirmDialog
        open={confirm === "import"}
        danger
        title="Replace data"
        message="This replaces all current data with the imported file. This cannot be undone."
        confirmLabel="Replace data"
        onCancel={() => setConfirm(null)}
        onConfirm={() => { if (result?.ok) { replaceData(result.data); setResult(null); toast({ message: "Data replaced", tone: "success" }); } setConfirm(null); }}
      />
      <ConfirmDialog
        open={confirm === "reset"}
        danger
        title="Reset to demo data"
        message="All your data will be replaced with the demo data. This cannot be undone."
        confirmLabel="Reset"
        onCancel={() => setConfirm(null)}
        onConfirm={() => { resetToSeed(); setResult(null); setConfirm(null); toast({ message: "Demo data restored", tone: "success" }); }}
      />
    </>
  );
}
