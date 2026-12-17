"use client";
import { createContext, useContext } from "react";

export interface ShellApi { openPalette: () => void; openHelp: () => void; openMenu: () => void }
export const ShellContext = createContext<ShellApi | null>(null);
export function useShell(): ShellApi {
  const c = useContext(ShellContext);
  if (!c) throw new Error("useShell must be used inside <Shell>");
  return c;
}
