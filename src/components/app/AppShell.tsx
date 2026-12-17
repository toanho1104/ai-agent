"use client";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog, Spinner, useToast } from "@/components/ui";
import { takeLoadError, useData } from "@/lib/store";
import { ProjectModal } from "@/components/projects/ProjectModal";
import { TaskModal } from "@/components/tasks/TaskModal";
import { CommandPalette } from "./CommandPalette";
import { DBProvider, UIProvider, useConfirmState, type TaskModalRequest } from "./context";
import { ShortcutsHelp } from "./ShortcutsHelp";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [taskReq, setTaskReq] = useState<TaskModalRequest | null>(null);
  const [projectReq, setProjectReq] = useState<{ id: string | null } | null>(null);
  const { req, confirm, settle } = useConfirmState();
  const gPending = useRef(0);


  const ui = useMemo(() => ({
    openTask: (r: TaskModalRequest = {}) => setTaskReq(r),
    openProject: (id?: string | null) => setProjectReq({ id: id ?? null }),
    confirm,
    openPalette: () => setPalette(true),
    openHelp: () => setHelp(true),
  }), [confirm]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector("dialog[open]")) return;
      if (gPending.current && Date.now() - gPending.current < 1500) {
        gPending.current = 0;
        const dest: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };
        const to = dest[e.key.toLowerCase()];
        if (to) { e.preventDefault(); router.push(to); return; }
      }
      if (e.key === "?") { e.preventDefault(); setHelp(true); }
      else if (e.key === "n") { e.preventDefault(); setTaskReq({}); }
      else if (e.key === "g") gPending.current = Date.now();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const closePalette = useCallback(() => setPalette(false), []);

  return (
    <UIProvider value={ui}>
      <div className="flex min-h-dvh">
        <div className="sticky top-0 hidden h-dvh md:block"><Sidebar /></div>
        {menu ? (
          <div className="fixed inset-0 z-40 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setMenu(false)} />
            <div className="relative h-full w-60 shadow-lg"><Sidebar onNavigate={() => setMenu(false)} /></div>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMenu(true)} />
          <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-6">
            <Suspense fallback={<div className="flex justify-center p-10"><Spinner /></div>}>{children}</Suspense>
          </main>
        </div>
      </div>
      <CommandPalette open={palette} onClose={closePalette} />
      <ShortcutsHelp open={help} onClose={() => setHelp(false)} />
      <TaskModal request={taskReq} onClose={() => setTaskReq(null)} />
      <ProjectModal request={projectReq} onClose={() => setProjectReq(null)} />
      <ConfirmDialog open={!!req} title={req?.title ?? ""} confirmLabel={req?.confirmLabel} danger={req?.danger} onConfirm={() => settle(true)} onCancel={() => settle(false)}>{req?.message}</ConfirmDialog>
    </UIProvider>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const data = useData();
  const toast = useToast();
  const theme = data?.settings.theme;

  useEffect(() => {
    const err = takeLoadError();
    if (err) toast({ message: err, tone: "danger", durationMs: 8000 });
  }, [data === null, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!theme) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.setAttribute("data-theme", theme === "system" ? (mq.matches ? "dark" : "light") : theme);
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  if (path.startsWith("/design")) return <>{children}</>;
  if (!data) return <div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading TeamDesk" /></div>;
  return <DBProvider data={data}><Shell>{children}</Shell></DBProvider>;
}
