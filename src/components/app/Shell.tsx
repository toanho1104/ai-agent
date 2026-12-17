"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Avatar, Button, Kbd } from "@/components/ui";
import { useMe } from "./AppProvider";
import { CommandPalette } from "./CommandPalette";
import { Icon } from "./Icon";
import { NotificationsBell } from "./Notifications";
import { ShellContext } from "./ShellContext";
import { ShortcutsHelp, useGlobalShortcuts } from "./Shortcuts";
import { Sidebar } from "./Sidebar";
import { useTaskModal } from "./TaskModal";
import { ThemeSync, ThemeToggle } from "./ThemeControls";
import { TimerIndicator } from "./TimerIndicator";

export function Shell({ children }: { children: ReactNode }) {
  const me = useMe();
  const { openNew } = useTaskModal();
  const [paletteOpen, setPalette] = useState(false);
  const [helpOpen, setHelp] = useState(false);
  const [menuOpen, setMenu] = useState(false);
  const openPalette = useCallback(() => setPalette(true), []);
  const openHelp = useCallback(() => setHelp(true), []);
  const openMenu = useCallback(() => setMenu(true), []);
  const newTask = useCallback(() => openNew(), [openNew]);
  useGlobalShortcuts({ openPalette, openHelp, newTask });
  const api = useMemo(() => ({ openPalette, openHelp, openMenu }), [openPalette, openHelp, openMenu]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <ShellContext value={api}>
      <ThemeSync />
      <div className="flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh md:block"><Sidebar /></aside>
        {menuOpen ? (
          <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setMenu(false)} />
            <div className="relative h-full w-60 shadow-lg"><Sidebar onNavigate={() => setMenu(false)} /></div>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-surface px-4">
            <button type="button" aria-label="Open menu" aria-expanded={menuOpen} onClick={openMenu} className="rounded-md p-2 text-muted hover:bg-surface-2 md:hidden"><Icon name="menu" /></button>
            <button type="button" onClick={openPalette} aria-label="Search (⌘K)" className="flex h-9 w-full max-w-xs items-center gap-2 rounded-md border border-border bg-bg px-3 text-[13px] text-muted hover:bg-surface-2">
              <Icon name="search" size={16} />
              <span className="flex-1 text-left">Search…</span>
              <Kbd>⌘K</Kbd>
            </button>
            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <TimerIndicator />
              <Button size="sm" onClick={newTask} className="hidden sm:inline-flex"><Icon name="plus" size={14} />New task</Button>
              <ThemeToggle />
              <NotificationsBell />
              <Link href="/settings" aria-label={`Signed in as ${me.name}. Open settings`} className="rounded-full"><Avatar name={me.name} color={me.color} size={30} /></Link>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1200px] flex-1 bg-bg p-4 md:p-6">{children}</main>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPalette(false)} />
      <ShortcutsHelp open={helpOpen} onClose={() => setHelp(false)} />
    </ShellContext>
  );
}
