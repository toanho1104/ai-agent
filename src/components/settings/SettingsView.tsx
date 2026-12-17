"use client";
import { useState } from "react";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, useToast } from "@/components/ui";
import { ColorSwatches } from "./ColorSwatches";
import { SettingsNav } from "./SettingsNav";
import { updateSettings, updateUser } from "@/lib/admin";
import { formatDate } from "@/lib/dates";
import { useAppData, useUpdate } from "@/lib/store";
import type { DateFormat, Theme } from "@/lib/types";

const FORMATS: DateFormat[] = ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"];

function ProfileCard() {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0]!;
  const [name, setName] = useState(me.name);
  const [color, setColor] = useState(me.color);
  const [error, setError] = useState("");

  const saveProfile = () => {
    if (!name.trim()) return setError("Name is required");
    setError("");
    update((d) => updateUser(d, me.id, { name: name.trim(), color }));
    toast({ message: "Profile saved", tone: "success" });
  };

  return (
<Card>
          <CardHeader title="Profile" />
          <div className="flex flex-col gap-4 p-5">
            <Field label="Name" error={error}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <div className="flex flex-col gap-1">
              <span className="text-[13px] font-medium">Avatar color</span>
              <ColorSwatches value={color} onChange={setColor} label="Avatar color" />
            </div>
            <div><Button onClick={saveProfile}>Save profile</Button></div>
          </div>
        </Card>
  );
}

export function SettingsView() {
  const data = useAppData()!;
  const update = useUpdate();
  const s = data.settings;
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <ProfileCard key={data.settings.currentUserId} />
        <Card>
          <CardHeader title="Preferences" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Acting as" hint="Switch user to try the app from another role.">
              {(p) => (
                <Select {...p} value={s.currentUserId} onChange={(e) => { update((d) => updateSettings(d, { currentUserId: e.target.value })); }}>
                  {data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                </Select>
              )}
            </Field>
            <Field label="Date format">
              {(p) => (
                <Select {...p} value={s.dateFormat} onChange={(e) => update((d) => updateSettings(d, { dateFormat: e.target.value as DateFormat }))}>
                  {FORMATS.map((f) => <option key={f} value={f}>{f} (e.g. {formatDate("2026-03-27", f)})</option>)}
                </Select>
              )}
            </Field>
            <Field label="Week starts on">
              {(p) => (
                <Select {...p} value={s.weekStartsOn} onChange={(e) => update((d) => updateSettings(d, { weekStartsOn: Number(e.target.value) as 0 | 1 }))}>
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </Select>
              )}
            </Field>
            <Field label="Theme">
              {(p) => (
                <Select {...p} value={s.theme} onChange={(e) => update((d) => updateSettings(d, { theme: e.target.value as Theme }))}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </Select>
              )}
            </Field>
          </div>
        </Card>
      </div>
    </>
  );
}
