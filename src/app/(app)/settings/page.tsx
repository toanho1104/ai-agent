"use client";
import { useState } from "react";
import { Card, CardHeader, Field, Input, PageHeader, Select } from "@/components/ui";
import { updateSettings, updateUser } from "@/lib/actions";
import { formatDate } from "@/lib/dates";
import type { DateFormat, Theme } from "@/lib/types";
import { mutate, useApp } from "@/components/app/AppProvider";
import { ColorPicker } from "@/components/app/ProjectFormModal";

export default function SettingsPage() {
  const { data, me, today } = useApp();
  const [name, setName] = useState(me.name);
  const [err, setErr] = useState("");
  const saveName = () => {
    if (!name.trim()) { setErr("Name is required."); return; }
    setErr("");
    if (name.trim() !== me.name) mutate((d) => updateUser(d, me.id, { name: name.trim() }));
  };
  const s = data.settings;
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Profile" description="How you appear to teammates" />
          <div className="flex flex-col gap-4 p-5" key={me.id}>
            <Field label="Name" error={err}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => { if (e.key === "Enter") saveName(); }} />}</Field>
            <div className="flex flex-col gap-1"><span className="text-[13px] font-medium">Avatar color</span><ColorPicker label="Avatar color" value={me.color} onChange={(c) => mutate((d) => updateUser(d, me.id, { color: c }))} /></div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Acting as" description="Switch user to simulate teammates (notifications and assignments follow the selected user)" />
          <div className="p-5">
            <Field label="Current user">{(p) => <Select {...p} value={s.currentUserId} onChange={(e) => mutate((d) => updateSettings(d, { currentUserId: e.target.value }))}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}</Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Date format" hint={`Example: ${formatDate(today, s.dateFormat)}`}>{(p) => <Select {...p} value={s.dateFormat} onChange={(e) => mutate((d) => updateSettings(d, { dateFormat: e.target.value as DateFormat }))}><option value="dd/MM/yyyy">dd/MM/yyyy</option><option value="MM/dd/yyyy">MM/dd/yyyy</option><option value="yyyy-MM-dd">yyyy-MM-dd</option></Select>}</Field>
            <Field label="Week starts on">{(p) => <Select {...p} value={String(s.weekStartsOn)} onChange={(e) => mutate((d) => updateSettings(d, { weekStartsOn: e.target.value === "0" ? 0 : 1 }))}><option value="1">Monday</option><option value="0">Sunday</option></Select>}</Field>
            <Field label="Theme">{(p) => <Select {...p} value={s.theme} onChange={(e) => mutate((d) => updateSettings(d, { theme: e.target.value as Theme }))}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}</Field>
          </div>
        </Card>
      </div>
    </>
  );
}
