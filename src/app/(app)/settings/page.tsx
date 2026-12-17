"use client";
import { useState } from "react";
import { Avatar, Card, CardHeader, cn, Field, Input, PageHeader, Select } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { formatDate } from "@/lib/dates";
import { LABEL_COLORS, type DateFormat, type Theme } from "@/lib/types";

const DATE_FORMATS: DateFormat[] = ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"];

function ProfileForm() {
  const { me, actions } = useApp();
  const [name, setName] = useState(me.name);
  const [error, setError] = useState<string>();
  const commit = () => {
    const n = name.trim();
    if (!n) { setError("Name is required"); return; }
    if (n.length > 60) { setError("Name must be at most 60 characters"); return; }
    setError(undefined);
    if (n !== me.name) actions.updateUser(me.id, { name: n });
  };
  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center gap-3"><Avatar name={me.name} color={me.color} size={44} /><div><p className="font-medium">{me.name}</p><p className="text-[13px] text-muted">{me.email} · {me.role}</p></div></div>
      <Field label="Name" error={error}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Avatar color</legend>
        <div className="flex flex-wrap gap-2">
          {LABEL_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Avatar color ${c}`} aria-pressed={me.color === c} onClick={() => actions.updateUser(me.id, { color: c })} className={cn("size-7 rounded-full border-2 border-transparent", me.color === c && "border-text")} style={{ background: c }} />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export default function SettingsPage() {
  const { data, me, actions } = useApp();
  const s = data.settings;
  return (
    <>
      <PageHeader title="Settings" description="Profile and preferences, saved in this browser." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Profile" />
          <ProfileForm key={me.id} />
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="space-y-4 p-5">
            <Field label="Acting as" hint="Switch user to simulate teammates (notifications, comments and changes use this user).">
              {(p) => <Select {...p} value={s.currentUserId} onChange={(e) => actions.updateSettings({ currentUserId: e.target.value })}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select>}
            </Field>
            <Field label="Theme">
              {(p) => <Select {...p} value={s.theme} onChange={(e) => actions.updateSettings({ theme: e.target.value as Theme })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></Select>}
            </Field>
            <Field label="Date format" hint={`Example: ${formatDate("2026-12-17", s.dateFormat)}`}>
              {(p) => <Select {...p} value={s.dateFormat} onChange={(e) => actions.updateSettings({ dateFormat: e.target.value as DateFormat })}>{DATE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}</Select>}
            </Field>
            <Field label="Week starts on">
              {(p) => <Select {...p} value={String(s.weekStartsOn)} onChange={(e) => actions.updateSettings({ weekStartsOn: Number(e.target.value) as 0 | 1 })}><option value="1">Monday</option><option value="0">Sunday</option></Select>}
            </Field>
          </div>
        </Card>
      </div>
    </>
  );
}
