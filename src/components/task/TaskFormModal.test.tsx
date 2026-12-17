import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { resetStoreForTests, getData } from "@/store/store";
import type { AppData } from "@/lib/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/tasks",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { useUI, type TaskFormState } from "@/components/ui-state";

function Opener({ opts }: { opts?: TaskFormState }) {
  const ui = useUI();
  return <button onClick={() => ui.openTaskForm(opts)}>open form</button>;
}

function setup(mutate?: (d: AppData) => void, opts?: TaskFormState) {
  const d = structuredClone(createSeedData()); // clone: seed objects may be shared across calls
  mutate?.(d);
  localStorage.setItem("teamdesk:data", JSON.stringify(d));
  render(<AppProviders><Opener opts={opts} /></AppProviders>);
  return d;
}
const open = async () => { await act(async () => { fireEvent.click(await screen.findByText("open form")); }); };
const dialog = () => screen.getByRole("dialog", { name: "New task" });

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
});

describe("TaskFormModal", () => {
  it("shows inline errors and focuses the first invalid field", async () => {
    setup();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));
    const title = within(dialog()).getByLabelText("Title");
    expect(screen.getByText("Title is required")).toBeInTheDocument();
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(document.activeElement).toBe(title);
  });

  it("flags an out-of-range estimate", async () => {
    setup();
    await open();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "x" } });
    fireEvent.change(screen.getByLabelText("Estimate (hours)"), { target: { value: "0.2" } });
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));
    expect(screen.getByText(/Estimate must be between 0.5 and 100/)).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByLabelText("Estimate (hours)"));
  });

  it("shows an empty state when every project is archived", async () => {
    setup((d) => d.projects.forEach((p) => { p.status = "archived"; }));
    await open();
    expect(screen.getByText("No active project")).toBeInTheDocument();
    expect(screen.queryByLabelText("Title")).toBeNull();
  });

  it("lists only project members as assignees and resets a non-member on project change", async () => {
    setup();
    await open();
    const assignee = screen.getByLabelText("Assignee") as HTMLSelectElement;
    const names = () => Array.from(assignee.options).map((o) => o.text);
    // p1 (first active) members: u1,u2,u3,u5 -> 4 users + Unassigned
    expect(names()).toHaveLength(5);
    const d = getData()!;
    const p1Member = d.users.find((u) => u.id === "u5")!; // not in p2
    fireEvent.change(assignee, { target: { value: "u5" } });
    expect(assignee.value).toBe("u5");
    expect(names()).toContain(p1Member.name);
    fireEvent.change(screen.getByLabelText("Project"), { target: { value: "p2" } });
    expect(assignee.value).toBe("");
    expect(names()).not.toContain(p1Member.name);
  });

  it("creates the task, shows a toast and closes", async () => {
    setup(undefined, { status: "review", dueDate: "2026-12-20" });
    const before = getData()!.tasks.length;
    await open();
    expect(screen.getByLabelText("Status")).toHaveValue("review");
    expect(screen.getByLabelText("Due date")).toHaveValue("2026-12-20");
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "  Brand new task " } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Create task" })); });
    const d = getData()!;
    expect(d.tasks).toHaveLength(before + 1);
    const created = d.tasks.find((t) => t.title === "Brand new task")!;
    expect(created.status).toBe("review");
    expect(created.dueDate).toBe("2026-12-20");
    expect(screen.getByText(`Task WEB-${created.number} created`)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "New task" })).toBeNull();
  });

  it("edits an existing task with the project locked", async () => {
    const d = createSeedData();
    const t = d.tasks.find((x) => x.projectId === "p1")!;
    setup(undefined, { taskId: t.id });
    await open();
    const edit = screen.getByRole("dialog", { name: "Edit task" });
    expect(within(edit).getByLabelText("Title")).toHaveValue(t.title);
    expect(within(edit).getByLabelText("Project")).toBeDisabled();
    fireEvent.change(within(edit).getByLabelText("Title"), { target: { value: "Renamed" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Save changes" })); });
    expect(getData()!.tasks.find((x) => x.id === t.id)!.title).toBe("Renamed");
    expect(screen.queryByRole("dialog", { name: "Edit task" })).toBeNull();
  });
});
