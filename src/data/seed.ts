import type { AppData, Priority, Task, TaskStatus } from "@/lib/types";

/**
 * Deterministic demo data. "Today" for the demo is 2026-12-17.
 * Used on first load and by "Reset to demo data". Do not make it random.
 */
const users = [
  { id: "u1", name: "Linh Tran", email: "linh@teamdesk.dev", role: "owner" as const, color: "#4f46e5" },
  { id: "u2", name: "Minh Nguyen", email: "minh@teamdesk.dev", role: "admin" as const, color: "#0ea5e9" },
  { id: "u3", name: "An Pham", email: "an@teamdesk.dev", role: "member" as const, color: "#10b981" },
  { id: "u4", name: "Bao Le", email: "bao@teamdesk.dev", role: "member" as const, color: "#f59e0b" },
  { id: "u5", name: "Chi Vo", email: "chi@teamdesk.dev", role: "member" as const, color: "#ec4899" },
  { id: "u6", name: "Duc Hoang", email: "duc@teamdesk.dev", role: "member" as const, color: "#8b5cf6" },
];

const labels = [
  { id: "l1", name: "bug", color: "#ef4444" },
  { id: "l2", name: "feature", color: "#4f46e5" },
  { id: "l3", name: "design", color: "#ec4899" },
  { id: "l4", name: "backend", color: "#64748b" },
  { id: "l5", name: "frontend", color: "#0ea5e9" },
  { id: "l6", name: "docs", color: "#10b981" },
];

const projects = [
  { id: "p1", name: "Website Redesign", key: "WEB", description: "New marketing site and design system.", color: "#4f46e5", status: "active" as const, memberIds: ["u1", "u2", "u3", "u5"], createdAt: "2026-10-01T09:00:00.000Z" },
  { id: "p2", name: "Mobile App", key: "MOB", description: "iOS and Android app, first public release.", color: "#0ea5e9", status: "active" as const, memberIds: ["u1", "u3", "u4", "u6"], createdAt: "2026-10-15T09:00:00.000Z" },
  { id: "p3", name: "Billing Service", key: "BIL", description: "Invoices, payments and tax rules.", color: "#10b981", status: "active" as const, memberIds: ["u2", "u4", "u6"], createdAt: "2026-11-02T09:00:00.000Z" },
  { id: "p4", name: "Q3 Research", key: "RES", description: "User interviews from Q3, archived.", color: "#64748b", status: "archived" as const, memberIds: ["u1", "u5"], createdAt: "2026-07-01T09:00:00.000Z" },
];

const titles: Record<string, string[]> = {
  p1: ["Hero section copy", "Pricing page layout", "Fix navbar overflow on mobile", "Design tokens audit", "Contact form validation", "Blog list pagination", "Footer links", "Lighthouse performance pass", "Dark mode for marketing pages", "Image optimization", "404 page", "Cookie banner"],
  p2: ["Login screen", "Push notification permissions", "Offline mode for task list", "Crash on Android 14 when rotating", "App store screenshots", "Onboarding flow", "Biometric unlock", "Deep links to tasks", "Settings screen", "Reduce bundle size", "Accessibility labels", "Beta feedback triage"],
  p3: ["Invoice PDF template", "Stripe webhook retries", "VAT rules for EU", "Refund flow", "Double charge on retry", "Monthly statement email", "Currency rounding tests", "Dunning emails", "Audit log for payments", "Tax report export"],
  p4: ["Interview script", "Synthesize findings", "Persona update", "Share readout"],
};

const statuses: TaskStatus[] = ["todo", "in_progress", "review", "done"];
const priorities: Priority[] = ["low", "medium", "high", "urgent"];
const dues = ["2026-12-10", "2026-12-15", "2026-12-17", "2026-12-18", "2026-12-21", "2026-12-24", "2026-12-31", "2027-01-08", null, "2026-12-12", "2027-01-15", null];

function buildTasks(): Task[] {
  const tasks: Task[] = [];
  let n = 0;
  for (const p of projects) {
    titles[p.id]!.forEach((title, i) => {
      n += 1;
      const status = p.status === "archived" ? "done" : statuses[(i + Math.floor(i / 4)) % 4]!;
      const members = p.memberIds;
      const created = `2026-${String(11 + (i % 2)).padStart(2, "0")}-${String(1 + ((i * 2) % 27)).padStart(2, "0")}T08:00:00.000Z`;
      tasks.push({
        id: `t${n}`,
        projectId: p.id,
        number: i + 1,
        title,
        description: i % 3 === 0 ? `Details for **${title}**.\n\nAcceptance: works on mobile and desktop.` : "",
        status,
        priority: priorities[(i + n) % 4]!,
        assigneeId: i % 5 === 4 ? null : members[i % members.length]!,
        labelIds: [labels[i % labels.length]!.id, ...(i % 4 === 0 ? [labels[(i + 2) % labels.length]!.id] : [])],
        dueDate: dues[(i + n) % dues.length]!,
        estimateHours: i % 3 === 2 ? null : 2 + (i % 5) * 2,
        subtasks: i % 3 === 0 ? [
          { id: `t${n}-s1`, title: "Draft", done: true },
          { id: `t${n}-s2`, title: "Review", done: status === "done" },
          { id: `t${n}-s3`, title: "Ship", done: status === "done" },
        ] : [],
        timeEntries: status !== "todo" ? [{ id: `t${n}-e1`, userId: members[i % members.length]!, startedAt: "2026-12-14T09:00:00.000Z", minutes: 30 + (i % 4) * 45 }] : [],
        recurrence: title === "Beta feedback triage" ? "weekly" : "none",
        order: i,
        createdAt: created,
        updatedAt: created,
        completedAt: status === "done" ? `2026-12-${String(4 + (i % 13)).padStart(2, "0")}T16:00:00.000Z` : null,
      });
    });
  }
  return tasks;
}

export function createSeedData(): AppData {
  const tasks = buildTasks();
  return {
    version: 1,
    users,
    projects,
    labels,
    tasks,
    comments: [
      { id: "c1", taskId: "t3", authorId: "u2", body: "Repro on iPhone SE: the menu wraps. @Linh can you check?", createdAt: "2026-12-15T10:12:00.000Z" },
      { id: "c2", taskId: "t3", authorId: "u1", body: "On it, will use `flex-wrap: nowrap` and a scroll container.", createdAt: "2026-12-15T11:40:00.000Z" },
      { id: "c3", taskId: "t16", authorId: "u4", body: "Crash log attached in the **beta** channel.", createdAt: "2026-12-16T08:05:00.000Z" },
    ],
    activity: [
      { id: "a1", type: "project.created", actorId: "u1", projectId: "p3", taskId: null, message: "Linh Tran created project Billing Service", at: "2026-11-02T09:00:00.000Z" },
      { id: "a2", type: "comment.created", actorId: "u2", projectId: "p1", taskId: "t3", message: "Minh Nguyen commented on WEB-3", at: "2026-12-15T10:12:00.000Z" },
      { id: "a3", type: "task.status", actorId: "u4", projectId: "p2", taskId: "t16", message: "Bao Le moved MOB-4 to In progress", at: "2026-12-16T08:00:00.000Z" },
    ],
    notifications: [
      { id: "n1", userId: "u1", message: "Minh Nguyen mentioned you on WEB-3", href: "/tasks/t3", read: false, at: "2026-12-15T10:12:00.000Z" },
      { id: "n2", userId: "u1", message: "You were assigned MOB-1", href: "/tasks/t13", read: false, at: "2026-12-14T09:00:00.000Z" },
      { id: "n3", userId: "u1", message: "WEB-9 is due tomorrow", href: "/tasks/t9", read: true, at: "2026-12-16T07:00:00.000Z" },
    ],
    settings: { currentUserId: "u1", theme: "system", dateFormat: "dd/MM/yyyy", weekStartsOn: 1 },
  };
}
