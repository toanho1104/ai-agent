"use client";
import { useState } from "react";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, useToast } from "@/components/ui";
import { ColorPicker } from "@/components/app/ColorPicker";
import { SettingsNav } from "@/components/app/SettingsNav";
import { updateSettings, updateUserProfile } from "@/lib/actions";
import { formatDate } from "@/lib/dates";
import { act, useDB, useMe } from "@/lib/store";
import type { DateFormat, Theme } from "@/lib/types";

const FORMATS: DateFormat[] = ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"];

function ProfileCard() {
  const me = useMe();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [color, setColor] = useState(me.color);
  const [prevId, setPrevId] = useState(me.id);
  if (prevId !== me.id) { setPrevId(me.id); setName(me.name); setColor(me.color); }
  const [error, setError] = useState("");
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Name is required."); return; }
    setError("");
    act((d) => updateUserProfile(d, me.id, { name: name.trim(), color }));
    toast({ message: "Profile saved", tone: "success" });
  };
  return (
    <Card>
      <CardHeader title="Profile" description="Your name and avatar color" />
      <form onSubmit={save} noValidate className="flex flex-col gap-4 p-5">
        <Field label="Name" error={error}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <div><p className="mb-1 text-[13px] font-medium">Avatar color</p><ColorPicker value={color} onChange={setColor} label="Avatar color" /></div>
        <div><Button type="submit">Save profile</Button></div>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const d = useDB();
  const s = d.settings;
  const set = (patch: Partial<typeof s>) => act((x) => updateSettings(x, patch));
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <ProfileCard />
        <Card>
          <CardHeader title="Preferences" />
          <div className="flex flex-col gap-4 p-5">
            <Field label="Acting as" hint="Switch user to simulate teammates (assignments and mentions notify the right person)">
              {(p) => <Select {...p} value={s.currentUserId} onChange={(e) => set({ currentUserId: e.target.value })}>{d.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}
            </Field>
            <Field label="Date format">
              {(p) => <Select {...p} value={s.dateFormat} onChange={(e) => set({ dateFormat: e.target.value as DateFormat })}>{FORMATS.map((f) => <option key={f} value={f}>{f} ({formatDate("2026-12-17", f)})</option>)}</Select>}
            </Field>
            <Field label="Week starts on">
              {(p) => <Select {...p} value={String(s.weekStartsOn)} onChange={(e) => set({ weekStartsOn: Number(e.target.value) as 0 | 1 })}><option value="1">Monday</option><option value="0">Sunday</option></Select>}
            </Field>
            <Field label="Theme">
              {(p) => <Select {...p} value={s.theme} onChange={(e) => set({ theme: e.target.value as Theme })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}
            </Field>
          </div>
        </Card>
      </div>
    </>
  );
}
