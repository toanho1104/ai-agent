import { Suspense, type ReactNode } from "react";
import { DataProvider } from "@/components/app/AppProvider";
import { ConfirmProvider } from "@/components/app/ConfirmProvider";
import { Shell } from "@/components/app/Shell";
import { TaskModalProvider } from "@/components/app/TaskModal";
import { ToastProvider } from "@/components/ui";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <DataProvider>
          <TaskModalProvider>
            <Shell>
              <Suspense fallback={null}>{children}</Suspense>
            </Shell>
          </TaskModalProvider>
        </DataProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
