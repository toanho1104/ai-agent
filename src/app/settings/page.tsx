"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, Avatar } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { LABEL_COLORS, type DateFormat, type Theme } from "@/lib/types";
import { useDB } from "@/components/app/context";

function Profile() {
  const { me, run } = useDB();
  const [name, setName] = useState(me.name);
  const [err, setErr] = useState("");
  const save = () => {
    if (!name.trim()) return setErr("Name is required");
    setErr("");
    run((d) => ({ ...d, users: d.users.map((u) => (u.id === me.id ? { ...u, name: name.trim() } : u)) }));
  };
  return (
    <div className="grid gap-4 p-5 sm:max-w-md">
      <Field label="Name" error={err}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") save(); }} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Avatar color</legend>
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Avatar color">
          {LABEL_COLORS.map((c) => <button key={c} type="button" role="radio" aria-checked={me.color === c} aria-label={`Color ${c}`} onClick={() => run((d) => ({ ...d, users: d.users.map((u) => (u.id === me.id ? { ...u, color: c } : u)) }))} className={`size-7 rounded-full border-2 ${me.color === c ? "border-text" : "border-transparent"}`} style={{ background: c }}>{me.color === c ? <span className="text-xs text-white">✓</span> : null}</button>)}
          <Avatar name={me.name} color={me.color} size={34} />
        </div>
      </fieldset>
    </div>
  );
}

export default function SettingsPage() {
  const { data, me, run } = useDB();
  const s = data.settings;
  const set = (p: Partial<typeof s>) => run((d) => ({ ...d, settings: { ...d.settings, ...p } }));
  return (
    <>
      <PageHeader title="Settings" actions={<><Link href="/settings/labels"><Button variant="secondary">Labels</Button></Link><Link href="/settings/data"><Button variant="secondary">Data</Button></Link></>} />
      <div className="space-y-6">
        <Card><CardHeader title="Profile" description="Your name and avatar" /><Profile key={me.id} /></Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="grid gap-4 p-5 sm:max-w-md">
            <Field label="Acting as" hint="Switch user to simulate teammates">{(p) => <Select {...p} value={s.currentUserId} onChange={(e) => set({ currentUserId: e.target.value })}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}</Field>
            <Field label="Theme">{(p) => <Select {...p} value={s.theme} onChange={(e) => set({ theme: e.target.value as Theme })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}</Field>
            <Field label="Date format" hint={`Example: ${formatDate("2026-12-17", s.dateFormat)}`}>{(p) => <Select {...p} value={s.dateFormat} onChange={(e) => set({ dateFormat: e.target.value as DateFormat })}><option value="dd/MM/yyyy">dd/MM/yyyy</option><option value="MM/dd/yyyy">MM/dd/yyyy</option><option value="yyyy-MM-dd">yyyy-MM-dd</option></Select>}</Field>
            <Field label="Week starts on">{(p) => <Select {...p} value={String(s.weekStartsOn)} onChange={(e) => set({ weekStartsOn: e.target.value === "0" ? 0 : 1 })}><option value="1">Monday</option><option value="0">Sunday</option></Select>}</Field>
          </div>
        </Card>
      </div>
    </>
  );
}
