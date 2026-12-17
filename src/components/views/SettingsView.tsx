"use client";
import { useState } from "react";
import { Card, CardHeader, Field, Input, PageHeader, Select, Avatar, cn, useToast } from "@/components/ui";
import { SettingsNav } from "@/components/settings/SettingsNav";
import { formatDate } from "@/lib/dates";
import { LABEL_COLORS, type DateFormat, type Theme } from "@/lib/types";
import { useActions } from "@/store/actions";
import { useCurrentUser, useFmt, useLoaded } from "@/store/hooks";

const DATE_FORMATS: DateFormat[] = ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"];
const COLOR_NAMES = ["Indigo", "Sky", "Green", "Amber", "Red", "Pink", "Violet", "Slate"];

export function SettingsView() {
  const d = useLoaded();
  const me = useCurrentUser();
  const fmt = useFmt();
  const actions = useActions();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [nameError, setNameError] = useState("");
  const [prevId, setPrevId] = useState(me.id);
  if (prevId !== me.id) {
    setPrevId(me.id);
    setName(me.name);
    setNameError("");
  }

  const commitName = () => {
    const n = name.trim();
    if (!n) return setNameError("Name is required");
    if (n.length > 60) return setNameError("Name must be 60 characters or fewer");
    setNameError("");
    if (n !== me.name) actions.updateUser(me.id, { name: n });
    setName(n);
  };

  return (
    <div>
      <PageHeader title="Settings" description="Your profile and preferences" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Profile" description="How you appear to the team" />
          <div className="grid gap-4 px-5 py-4">
            <Field label="Name" error={nameError}>
              {(p) => (
                <Input
                  {...p}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => { if (e.key === "Enter") commitName(); }}
                />
              )}
            </Field>
            <div role="radiogroup" aria-label="Avatar color" className="flex flex-col gap-2">
              <span className="text-[13px] font-medium">Avatar color</span>
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={me.name} color={me.color} size={36} />
                {LABEL_COLORS.map((c, i) => {
                  const selected = me.color === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={COLOR_NAMES[i]}
                      onClick={() => actions.updateUser(me.id, { color: c })}
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-full border-2 text-xs font-bold text-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected ? "border-text" : "border-transparent",
                      )}
                      style={{ background: c }}
                    >
                      {selected ? <span aria-hidden>✓</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
            <Field label="Acting as" hint="Switch which team member you are acting as">
              {(p) => (
                <Select
                  {...p}
                  value={d.settings.currentUserId}
                  onChange={(e) => {
                    const u = d.users.find((x) => x.id === e.target.value);
                    if (!u) return;
                    actions.updateSettings({ currentUserId: u.id });
                    toast({ message: `Now acting as ${u.name}`, tone: "success" });
                  }}
                >
                  {d.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </Select>
              )}
            </Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <div className="grid gap-4 px-5 py-4">
            <Field label="Date format" hint={`Example: ${formatDate(fmt.today, d.settings.dateFormat)}`}>
              {(p) => (
                <Select {...p} value={d.settings.dateFormat} onChange={(e) => actions.updateSettings({ dateFormat: e.target.value as DateFormat })}>
                  {DATE_FORMATS.map((f) => <option key={f} value={f}>{f} ({formatDate(fmt.today, f)})</option>)}
                </Select>
              )}
            </Field>
            <Field label="Week starts on">
              {(p) => (
                <Select {...p} value={String(d.settings.weekStartsOn)} onChange={(e) => actions.updateSettings({ weekStartsOn: e.target.value === "0" ? 0 : 1 })}>
                  <option value="1">Monday</option>
                  <option value="0">Sunday</option>
                </Select>
              )}
            </Field>
            <Field label="Theme">
              {(p) => (
                <Select {...p} value={d.settings.theme} onChange={(e) => actions.updateSettings({ theme: e.target.value as Theme })}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </Select>
              )}
            </Field>
          </div>
        </Card>
      </div>
    </div>
  );
}
