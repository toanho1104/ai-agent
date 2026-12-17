import { Suspense } from "react";
import { AppProviders } from "@/components/shell/AppProviders";
import { AppShell } from "@/components/shell/AppShell";
import { Spinner } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center bg-bg"><Spinner label="Loading" /></div>}>
      <AppProviders>
        <AppShell>{children}</AppShell>
      </AppProviders>
    </Suspense>
  );
}
