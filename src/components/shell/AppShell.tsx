"use client";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The menu is open only for the path it was opened on, so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  return (
    <div className="flex min-h-dvh bg-bg text-text">
      <Sidebar open={open} onClose={() => setOpenAt(null)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar menuOpen={open} onMenu={() => setOpenAt(pathname)} />
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
