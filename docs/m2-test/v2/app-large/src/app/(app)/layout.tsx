import { Suspense } from "react";
import { Shell } from "@/components/app/Shell";
import { ToastProvider, Spinner } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <Suspense fallback={<div className="flex justify-center p-12"><Spinner /></div>}>
        <Shell>{children}</Shell>
      </Suspense>
    </ToastProvider>
  );
}
