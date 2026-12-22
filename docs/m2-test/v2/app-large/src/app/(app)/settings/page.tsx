"use client";
import { Loaded } from "@/components/app/Loaded";
import { Card, Field, Select } from "@/components/ui";
import { updateData } from "@/lib/store";
import { DATE_FORMATS } from "@/lib/tasks";
import type { DateFormat } from "@/lib/types";

export default function SettingsPage() {
  return (
    <Loaded>
      {(data) => (
        <div className="space-y-4">
          <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
          <Card className="p-5">
            <Field label="Date format" hint="Used for dates on the task detail page.">
              {(props) => (
                <Select {...props} data-testid="settings-date-format" className="max-w-48" value={data.settings.dateFormat}
                  onChange={(e) => updateData((d) => ({ ...d, settings: { ...d.settings, dateFormat: e.target.value as DateFormat } }))}>
                  {DATE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Week starts on" hint="First day of the week in the calendar." className="mt-4">
              {(props) => (
                <Select {...props} data-testid="settings-week-start" className="max-w-48" value={String(data.settings.weekStartsOn)}
                  onChange={(e) => updateData((d) => ({ ...d, settings: { ...d.settings, weekStartsOn: e.target.value === "0" ? 0 : 1 } }))}>
                  <option value="1">Monday</option>
                  <option value="0">Sunday</option>
                </Select>
              )}
            </Field>
          </Card>
        </div>
      )}
    </Loaded>
  );
}
