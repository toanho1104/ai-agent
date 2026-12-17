"use client";
import Link from "next/link";
import { IconMenu, IconSearch } from "@/components/icons";
import { useUI } from "@/components/ui-state";
import { Avatar, Kbd } from "@/components/ui";
import { useCurrentUser } from "@/store/hooks";
import { NotificationsBell } from "./NotificationsBell";
import { ThemeToggle } from "./ThemeToggle";
import { TimerChip } from "./TimerChip";

export function TopBar({ onMenu, menuOpen }: { onMenu: () => void; menuOpen: boolean }) {
  const { openPalette } = useUI();
  const user = useCurrentUser();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
        className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 md:hidden"
      >
        <IconMenu />
      </button>
      <button
        type="button"
        onClick={openPalette}
        aria-label="Search (Command palette)"
        className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-border bg-bg px-3 text-[13px] text-muted hover:bg-surface-2"
      >
        <IconSearch size={16} />
        <span className="flex-1 text-left">Search tasks and projects</span>
        <Kbd>⌘K</Kbd>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        <TimerChip />
        <NotificationsBell />
        <ThemeToggle />
        <Link href="/settings" aria-label={`${user.name}, open settings`} className="ml-1 rounded-full">
          <Avatar name={user.name} color={user.color} size={30} />
        </Link>
      </div>
    </header>
  );
}
