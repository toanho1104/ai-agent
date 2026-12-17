"use client";
import { usePathname } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close explicitly whenever the path changes (adjusting state during render, no effect needed).
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="flex min-h-dvh bg-bg text-text">
      <Sidebar open={open} onClose={close} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar menuOpen={open} onMenu={() => setOpen(true)} />
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
