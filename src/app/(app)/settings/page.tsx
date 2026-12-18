"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, cn } from "@/components/ui";
import { useApp } from "@/components/AppContext";
import { formatDate } from "@/lib/dates";
import { updateSettings, updateUser } from "@/lib/ops";
import { LABEL_COLORS, type DateFormat, type Theme } from "@/lib/types";

export default function SettingsPage() {
  const app = useApp();
  const { me, data } = app;
  const s = data.settings;
  return (
    <>
      <PageHeader title="Settings" actions={<><Link href="/settings/labels" className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">Labels</Link><Link href="/settings/data" className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2">Data</Link></>} />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Profile" description="Your name and avatar color." />
          <div className="grid gap-4 p-5">
            <ProfileName key={me.id} id={me.id} name={me.name} />
            <fieldset>
              <legend className="mb-1 text-[13px] font-medium">Avatar color</legend>
              <div className="flex flex-wrap gap-2">
                {LABEL_COLORS.map((c) => (
                  <label key={c} className="cursor-pointer">
                    <input type="radio" name="avatar-color" className="peer sr-only" checked={me.color === c} onChange={() => app.update((d) => updateUser(d, me.id, { color: c }))} aria-label={`Avatar color ${c}`} />
                    <span className={cn("block size-7 rounded-full border-2 border-transparent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ring", me.color === c && "border-text")} style={{ background: c }} />
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </Card>
        <Card>
          <CardHeader title="Acting as" description="Switch user to simulate teammates (assignments, mentions and notifications follow the selected user)." />
          <div className="p-5">
            <Field label="Current user">{(p) => <Select {...p} value={s.currentUserId} onChange={(e) => app.update((d) => updateSettings(d, { currentUserId: e.target.value }))}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}</Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <Field label="Date format" hint={`Example: ${formatDate(app.today, s.dateFormat)}`}>{(p) => <Select {...p} value={s.dateFormat} onChange={(e) => app.update((d) => updateSettings(d, { dateFormat: e.target.value as DateFormat }))}><option value="dd/MM/yyyy">dd/MM/yyyy</option><option value="MM/dd/yyyy">MM/dd/yyyy</option><option value="yyyy-MM-dd">yyyy-MM-dd</option></Select>}</Field>
            <Field label="Week starts on">{(p) => <Select {...p} value={String(s.weekStartsOn)} onChange={(e) => app.update((d) => updateSettings(d, { weekStartsOn: e.target.value === "0" ? 0 : 1 }))}><option value="1">Monday</option><option value="0">Sunday</option></Select>}</Field>
            <Field label="Theme">{(p) => <Select {...p} value={s.theme} onChange={(e) => app.update((d) => updateSettings(d, { theme: e.target.value as Theme }))}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}</Field>
          </div>
        </Card>
      </div>
    </>
  );
}

function ProfileName({ id, name }: { id: string; name: string }) {
  const app = useApp();
  const [value, setValue] = useState(name);
  const err = value.trim() ? undefined : "Name is required";
  return (
    <div className="flex items-end gap-2">
      <Field label="Name" error={err} className="flex-1">{(p) => <Input {...p} value={value} onChange={(e) => setValue(e.target.value)} />}</Field>
      <Button disabled={!!err || value.trim() === name} onClick={() => app.update((d) => updateUser(d, id, { name: value.trim() }))}>Save</Button>
    </div>
  );
}
