"use client";
import { useState } from "react";
import { ColorPicker } from "@/components/app/ProjectModal";
import { useApp } from "@/components/app/context";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select } from "@/components/ui";
import * as A from "@/lib/actions";
import { formatDate } from "@/lib/dates";
import { mutate } from "@/lib/store";
import type { DateFormat, Theme } from "@/lib/types";
import { SettingsNav } from "./SettingsNav";

export default function Settings() {
  const { data, me, toast, today } = useApp();
  const s = data.settings;
  const [name, setName] = useState(me.name);
  const [err, setErr] = useState("");
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Name is required.");
    setErr("");
    mutate((d) => A.updateUser(d, me.id, { name: name.trim() }));
    toast({ message: "Profile saved", tone: "success" });
  };
  const set = (p: Parameters<typeof A.updateSettings>[1]) => mutate((d) => A.updateSettings(d, p));
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="flex max-w-2xl flex-col gap-6">
        <Card>
          <CardHeader title="Profile" description="The user you are acting as" />
          <form onSubmit={save} className="flex flex-col gap-3 p-5" key={me.id}>
            <Field label="Name" error={err}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <div><p className="mb-1 text-[13px] font-medium">Avatar color</p><ColorPicker value={me.color} onChange={(color) => mutate((d) => A.updateUser(d, me.id, { color }))} label="Avatar color" /></div>
            <div><Button type="submit">Save profile</Button></div>
          </form>
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <Field label="Acting as" hint="Switch user to simulate teammates.">
              {(p) => <Select {...p} value={s.currentUserId} onChange={(e) => { set({ currentUserId: e.target.value }); setName(data.users.find((u) => u.id === e.target.value)?.name ?? ""); }}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}
            </Field>
            <Field label="Theme">{(p) => <Select {...p} value={s.theme} onChange={(e) => set({ theme: e.target.value as Theme })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}</Field>
            <Field label="Date format" hint={`Example: ${formatDate(today, s.dateFormat)}`}>
              {(p) => <Select {...p} value={s.dateFormat} onChange={(e) => set({ dateFormat: e.target.value as DateFormat })}><option value="dd/MM/yyyy">dd/MM/yyyy</option><option value="MM/dd/yyyy">MM/dd/yyyy</option><option value="yyyy-MM-dd">yyyy-MM-dd</option></Select>}
            </Field>
            <Field label="Week starts on">{(p) => <Select {...p} value={String(s.weekStartsOn)} onChange={(e) => set({ weekStartsOn: Number(e.target.value) as 0 | 1 })}><option value="1">Monday</option><option value="0">Sunday</option></Select>}</Field>
          </div>
        </Card>
      </div>
    </>
  );
}
