import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { SettingsView } from "@/components/views/SettingsView";

export default function SettingsPage() {
  return (
    <Suspense fallback={<Spinner label="Loading settings" />}>
      <SettingsView />
    </Suspense>
  );
}
