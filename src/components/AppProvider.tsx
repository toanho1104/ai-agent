"use client";
import { createContext, use, useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { Spinner, useToast } from "@/components/ui";
import type { AppData, Comment, Label, Project, Role, Settings, Subtask, Task, TaskStatus, User } from "@/lib/types";
import { consumeRecovered, getData, getServerSnapshot, getSnapshot, setData, subscribe } from "@/lib/store";
import * as ops from "@/lib/ops";
import { nowIso } from "@/lib/clock";
import { todayISO } from "@/lib/dates";
import { createSeedData } from "@/data/seed";

export interface Actions {
  createTask(input: ops.NewTask): Task;
  updateTask(id: string, patch: ops.TaskPatch): void;
  moveTask(id: string, status: TaskStatus, beforeId: string | null): void;
  deleteTask(id: string): void;
  bulkUpdate(ids: string[], patch: ops.TaskPatch): void;
  bulkAddLabel(ids: string[], labelId: string): void;
  bulkDelete(ids: string[]): void;
  addSubtask(taskId: string, title: string): void;
  renameSubtask(taskId: string, id: string, title: string): void;
  toggleSubtask(taskId: string, id: string): void;
  deleteSubtask(taskId: string, id: string): void;
  moveSubtask(taskId: string, id: string, dir: -1 | 1): void;
  addComment(taskId: string, body: string): void;
  deleteComment(id: string): void;
  startTimer(taskId: string): void;
  stopTimer(): void;
  addTimeEntry(taskId: string, minutes: number, date: string, note: string): void;
  removeTimeEntry(taskId: string, entryId: string): void;
  createProject(input: Pick<Project, "name" | "key" | "description" | "color" | "memberIds">): Project;
  updateProject(id: string, patch: Partial<Pick<Project, "name" | "key" | "description" | "color" | "memberIds">>): void;
  setProjectArchived(id: string, archived: boolean): void;
  createLabel(name: string, color: string): void;
  updateLabel(id: string, name: string, color: string): void;
  deleteLabel(id: string): void;
  addUser(input: { name: string; email: string; role: Role; color: string }): void;
  changeRole(id: string, role: Role): void;
  removeUser(id: string): void;
  updateUser(id: string, patch: Partial<Pick<User, "name" | "color">>): void;
  updateSettings(patch: Partial<Settings>): void;
  markRead(id: string): void;
  markAllRead(): void;
  replaceData(data: AppData): void;
  resetData(): void;
}

interface AppContextValue { data: AppData; me: User; today: string; actions: Actions }
const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const v = use(AppContext);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
}

function applyTheme(theme: Settings["theme"]) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

export function AppProvider({ children }: { children: ReactNode }) {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toast = useToast();

  useEffect(() => {
    if (data && consumeRecovered()) toast({ message: "Saved data was unreadable, so demo data was loaded.", tone: "danger" });
  }, [data, toast]);

  const theme = data?.settings.theme;
  useEffect(() => {
    if (!theme) return;
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);

  const actions = useMemo<Actions>(() => {
    const ctx = (): ops.Ctx => ({ actorId: getData().settings.currentUserId, at: nowIso() });
    const run = (f: (d: AppData, c: ops.Ctx) => AppData) => { const c = ctx(); setData((d) => f(d, c)); };
    const undoable = (message: string, undo: () => void) => toast({ message, action: { label: "Undo", onClick: undo }, durationMs: 5000 });
    const patchSubtasks = (taskId: string, f: (s: Subtask[]) => Subtask[]) => {
      const t = getData().tasks.find((x) => x.id === taskId);
      if (t) run((d, c) => ops.updateTask(d, taskId, { subtasks: f(t.subtasks) }, c));
    };
    return {
      createTask(input) {
        const c = ctx();
        const res = ops.createTask(getData(), input, c);
        setData(res.data);
        toast({ message: `Created ${ops.taskCode(res.data, res.task)}`, tone: "success" });
        return res.task;
      },
      updateTask: (id, patch) => run((d, c) => ops.updateTask(d, id, patch, c)),
      moveTask: (id, status, beforeId) => run((d, c) => ops.moveTask(d, id, status, beforeId, c)),
      deleteTask(id) {
        const d0 = getData();
        const task = d0.tasks.find((t) => t.id === id);
        if (!task) return;
        const comments = d0.comments.filter((c) => c.taskId === id);
        const code = ops.taskCode(d0, task);
        run((d, c) => ops.deleteTask(d, id, c));
        undoable(`Deleted ${code}`, () => setData((d) => ops.restoreTask(d, task, comments)));
      },
      bulkUpdate: (ids, patch) => run((d, c) => ops.bulkUpdateTasks(d, ids, patch, c)),
      bulkAddLabel: (ids, labelId) => run((d, c) => ops.bulkAddLabel(d, ids, labelId, c)),
      bulkDelete(ids) {
        const d0 = getData();
        const tasks = d0.tasks.filter((t) => ids.includes(t.id));
        const comments = d0.comments.filter((c) => ids.includes(c.taskId));
        run((d, c) => ops.bulkDeleteTasks(d, ids, c));
        undoable(`Deleted ${tasks.length} task${tasks.length === 1 ? "" : "s"}`, () => setData((d) => tasks.reduce((acc, t) => ops.restoreTask(acc, t, comments.filter((c) => c.taskId === t.id)), d)));
      },
      addSubtask: (taskId, title) => { if (title.trim()) patchSubtasks(taskId, (s) => [...s, { id: ops.uid("s"), title: title.trim(), done: false }]); },
      renameSubtask: (taskId, id, title) => { if (title.trim()) patchSubtasks(taskId, (s) => s.map((x) => (x.id === id ? { ...x, title: title.trim() } : x))); },
      toggleSubtask: (taskId, id) => patchSubtasks(taskId, (s) => s.map((x) => (x.id === id ? { ...x, done: !x.done } : x))),
      deleteSubtask(taskId, id) {
        const t = getData().tasks.find((x) => x.id === taskId);
        const idx = t?.subtasks.findIndex((s) => s.id === id) ?? -1;
        if (!t || idx < 0) return;
        const sub = t.subtasks[idx]!;
        patchSubtasks(taskId, (s) => s.filter((x) => x.id !== id));
        undoable("Deleted subtask", () => patchSubtasks(taskId, (s) => (s.some((x) => x.id === id) ? s : [...s.slice(0, idx), sub, ...s.slice(idx)])));
      },
      moveSubtask: (taskId, id, dir) => patchSubtasks(taskId, (s) => ops.moveItem(s, s.findIndex((x) => x.id === id), dir)),
      addComment: (taskId, body) => run((d, c) => ops.addComment(d, taskId, body, c)),
      deleteComment(id) {
        const comment: Comment | undefined = getData().comments.find((c) => c.id === id);
        if (!comment) return;
        setData((d) => ops.deleteComment(d, id));
        undoable("Deleted comment", () => setData((d) => ops.restoreComment(d, comment)));
      },
      startTimer: (taskId) => run((d, c) => ops.startTimer(d, c.actorId, taskId, c.at)),
      stopTimer: () => run((d, c) => ops.stopTimer(d, c.actorId, c.at)),
      addTimeEntry: (taskId, minutes, date, note) => run((d, c) => ops.addTimeEntry(d, taskId, { userId: c.actorId, startedAt: new Date(`${date}T12:00:00`).toISOString(), minutes, note: note.trim() || undefined })),
      removeTimeEntry: (taskId, entryId) => setData((d) => ops.removeTimeEntry(d, taskId, entryId)),
      createProject(input) {
        const res = ops.createProject(getData(), input, ctx());
        setData(res.data);
        return res.project;
      },
      updateProject: (id, patch) => run((d, c) => ops.updateProject(d, id, patch, c)),
      setProjectArchived: (id, archived) => run((d, c) => ops.setProjectArchived(d, id, archived, c)),
      createLabel: (name, color) => run((d, c) => ops.createLabel(d, name, color, c)),
      updateLabel: (id, name, color) => run((d, c) => ops.updateLabel(d, id, name, color, c)),
      deleteLabel: (id) => run((d, c) => ops.deleteLabel(d, id, c)),
      addUser: (input) => run((d, c) => ops.addUser(d, input, c)),
      changeRole: (id, role) => run((d, c) => ops.changeRole(d, id, role, c)),
      removeUser: (id) => run((d, c) => ops.removeUser(d, id, c)),
      updateUser: (id, patch) => setData((d) => ops.updateUser(d, id, patch)),
      updateSettings: (patch) => setData((d) => ops.updateSettings(d, patch)),
      markRead: (id) => setData((d) => ops.markNotificationRead(d, id)),
      markAllRead: () => setData((d) => ops.markAllRead(d, d.settings.currentUserId)),
      replaceData: (next) => setData(next),
      resetData: () => setData(createSeedData()),
    };
  }, [toast]);

  const value = useMemo<AppContextValue | null>(() => {
    if (!data) return null;
    const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0];
    if (!me) return null;
    return { data, me, today: todayISO(), actions };
  }, [data, actions]);

  if (!value) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg"><Spinner label="Loading TeamDesk" /></div>
    );
  }
  return <AppContext value={value}>{children}</AppContext>;
}

export type { Label };
