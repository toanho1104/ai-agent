import { Suspense } from "react";
import { Providers } from "@/components/app/Providers";
import { Shell } from "@/components/app/Shell";
import { Spinner } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><Spinner /></div>}>
      <Providers>
        <Shell>{children}</Shell>
      </Providers>
    </Suspense>
  );
}
