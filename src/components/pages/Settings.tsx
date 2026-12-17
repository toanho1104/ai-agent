"use client";
import { useState } from "react";
import { useData, useMe } from "@/components/app/AppProvider";
import { applyTheme } from "@/components/app/ThemeControls";
import { Avatar, Button, Card, CardHeader, cn, Field, Input, PageHeader, Select, useToast } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { getSnapshot, setData } from "@/lib/store";
import { LABEL_COLORS, type AppData, type DateFormat, type Settings as SettingsT, type Theme } from "@/lib/types";
import { SettingsNav } from "./SettingsNav";

const FORMATS: DateFormat[] = ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"];

function save(fn: (d: AppData) => AppData) {
  const d = getSnapshot();
  if (d) setData(fn(d));
}
const saveSettings = (s: Partial<SettingsT>) => save((d) => ({ ...d, settings: { ...d.settings, ...s } }));

export function Settings() {
  const data = useData();
  const me = useMe();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [error, setError] = useState("");
  const sample = "2026-12-17";
  function saveName() {
    if (!name.trim()) { setError("Name is required"); return; }
    setError("");
    save((d) => ({ ...d, users: d.users.map((u) => (u.id === me.id ? { ...u, name: name.trim() } : u)) }));
    toast({ message: "Profile saved", tone: "success" });
  }
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Profile" description="The current user" />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3"><Avatar name={me.name} color={me.color} size={44} /><span className="text-[13px] text-muted">{me.email} · {me.role}</span></div>
            <Field label="Name" error={error}>{(p) => <Input {...p} key={me.id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <fieldset>
              <legend className="mb-1 text-[13px] font-medium">Avatar color</legend>
              <div className="flex flex-wrap gap-2">
                {LABEL_COLORS.map((c) => (
                  <label key={c} className={cn("flex size-8 cursor-pointer items-center justify-center rounded-full text-white focus-within:ring-2 focus-within:ring-ring", me.color === c && "ring-2 ring-text ring-offset-2 ring-offset-surface")} style={{ background: c }}>
                    <input type="radio" name="avatar-color" className="sr-only" aria-label={`Avatar color ${c}`} checked={me.color === c} onChange={() => save((d) => ({ ...d, users: d.users.map((u) => (u.id === me.id ? { ...u, color: c } : u)) }))} />
                    {me.color === c ? <span aria-hidden>✓</span> : null}
                  </label>
                ))}
              </div>
            </fieldset>
            <div><Button onClick={saveName}>Save profile</Button></div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="flex flex-col gap-4 p-5">
            <Field label="Acting as" hint="Switch user to simulate teammates (notifications, timers and comments follow this user).">
              {(p) => <Select {...p} value={me.id} onChange={(e) => { saveSettings({ currentUserId: e.target.value }); setName(data.users.find((u) => u.id === e.target.value)?.name ?? ""); }}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}
            </Field>
            <Field label="Date format" hint={`Example: ${formatDate(sample, data.settings.dateFormat)}`}>{(p) => <Select {...p} value={data.settings.dateFormat} onChange={(e) => saveSettings({ dateFormat: e.target.value as DateFormat })}>{FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}</Select>}</Field>
            <Field label="Week starts on">{(p) => <Select {...p} value={String(data.settings.weekStartsOn)} onChange={(e) => saveSettings({ weekStartsOn: e.target.value === "0" ? 0 : 1 })}><option value="1">Monday</option><option value="0">Sunday</option></Select>}</Field>
            <Field label="Theme">{(p) => <Select {...p} value={data.settings.theme} onChange={(e) => { const t = e.target.value as Theme; saveSettings({ theme: t }); applyTheme(t); }}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}</Field>
          </div>
        </Card>
      </div>
    </>
  );
}
