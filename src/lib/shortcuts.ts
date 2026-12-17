/** How long a pending `g` waits for its second key. */
export const G_TIMEOUT_MS = 1500;
/** gAt: time (ms) the pending `g` was pressed; without it (or without `now` on the key) it never expires. */
export type ShortcutState = { pendingG: boolean; gAt?: number };
export type KeyInfo = {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  /** Current time in ms, from the app clock; enables the pending-g timeout. */
  now?: number;
  target?: { tagName?: string; isContentEditable?: boolean } | null;
};
export type ShortcutAction = "palette" | "help" | "newTask" | `go:${string}` | null;

export const initialShortcutState: ShortcutState = { pendingG: false };

const GO: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };

function isTyping(t: KeyInfo["target"]): boolean {
  if (!t) return false;
  const tag = (t.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable === true;
}

/** Pure key handling for the global shortcuts. */
export function resolveShortcut(state: ShortcutState, e: KeyInfo): { action: ShortcutAction; nextState: ShortcutState } {
  const idle: ShortcutState = { pendingG: false };
  const mod = !!(e.metaKey || e.ctrlKey);
  if (mod && !e.altKey && e.key.toLowerCase() === "k") return { action: "palette", nextState: idle };
  if (mod || e.altKey || isTyping(e.target)) return { action: null, nextState: idle };
  const expired = state.pendingG && state.gAt !== undefined && e.now !== undefined && e.now - state.gAt > G_TIMEOUT_MS;
  if (state.pendingG && !expired) {
    const dest = GO[e.key.toLowerCase()];
    return { action: dest ? `go:${dest}` : null, nextState: idle };
  }
  if (e.key === "?") return { action: "help", nextState: idle };
  if (e.key === "n") return { action: "newTask", nextState: idle };
  if (e.key === "g") return { action: null, nextState: e.now === undefined ? { pendingG: true } : { pendingG: true, gAt: e.now } };
  return { action: null, nextState: idle };
}
