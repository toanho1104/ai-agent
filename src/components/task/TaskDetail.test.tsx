import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import type { AppData } from "@/lib/types";
import { getData, resetStoreForTests } from "@/store/store";

const nav = vi.hoisted(() => ({ id: "t1", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => `/tasks/${nav.id}`,
  useParams: () => ({ id: nav.id }),
  useRouter: () => ({ push: nav.push, replace: vi.fn() }),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { TaskDetail } from "./TaskDetail";

function setup(mutate?: (d: AppData) => void, id = "t1") {
  nav.id = id;
  const d = structuredClone(createSeedData());
  mutate?.(d);
  localStorage.setItem("teamdesk:data", JSON.stringify(d));
  render(<AppProviders><TaskDetail /></AppProviders>);
  return d;
}
const task = () => getData()!.tasks.find((t) => t.id === nav.id)!;

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
  nav.push.mockClear();
});

describe("TaskDetail", () => {
  it("shows a not-found state with a link to /tasks", async () => {
    setup(undefined, "nope");
    expect(await screen.findByText("Task not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to tasks" })).toHaveAttribute("href", "/tasks");
  });

  it("limits assignees to project members", async () => {
    const d = setup();
    const project = d.projects.find((p) => p.id === d.tasks.find((t) => t.id === "t1")!.projectId)!;
    const select = await screen.findByLabelText("Assignee");
    const names = within(select).getAllByRole("option").map((o) => o.textContent);
    expect(names).toEqual(["Unassigned", ...project.memberIds.map((id) => d.users.find((u) => u.id === id)!.name)]);
    const outsider = d.users.find((u) => !project.memberIds.includes(u.id))!;
    expect(names).not.toContain(outsider.name);
  });

  it("edits fields inline through updateTask", async () => {
    setup();
    fireEvent.change(await screen.findByLabelText("Priority"), { target: { value: "urgent" } });
    expect(task().priority).toBe("urgent");
    const title = screen.getByLabelText("Title");
    fireEvent.change(title, { target: { value: "Renamed" } });
    fireEvent.blur(title);
    expect(task().title).toBe("Renamed");
  });

  it("is read-only for an archived project", async () => {
    setup((d) => {
      const t = d.tasks.find((x) => x.id === "t1")!;
      d.projects.find((p) => p.id === t.projectId)!.status = "archived";
    });
    expect(await screen.findByLabelText("Priority")).toBeDisabled();
    expect(screen.getByLabelText("Status")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Add subtask" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add comment" })).toBeNull();
    expect(screen.getByRole("button", { name: "Start timer" })).toBeDisabled();
  });

  it("disables Delete and hides Edit for an archived project", async () => {
    setup((d) => {
      d.projects.find((p) => p.id === d.tasks.find((x) => x.id === "t1")!.projectId)!.status = "archived";
    });
    expect(await screen.findByRole("button", { name: "Delete task" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit task" })).toBeDisabled();
  });

  it("opens the edit form prefilled from the Edit button", async () => {
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Edit task" }));
    const dialog = await screen.findByRole("dialog");
    expect((within(dialog).getByLabelText("Title") as HTMLInputElement).value).toBe(task().title);
    expect((within(dialog).getByLabelText("Priority") as HTMLSelectElement).value).toBe(task().priority);
  });

  it("shows created and updated timestamps in the sidebar", async () => {
    setup();
    await screen.findByLabelText("Priority");
    expect(screen.getByText("Created")).toBeInTheDocument();
    expect(screen.getByText("Updated")).toBeInTheDocument();
    expect(screen.getAllByText(/^\d{2}\/\d{2}\/\d{4}$|^\d{4}-\d{2}-\d{2}$/).length).toBeGreaterThanOrEqual(2);
  });

  it("keeps Stop enabled for the user's running timer on an archived project's task", async () => {
    setup((d) => {
      const t = d.tasks.find((x) => x.id === "t1")!;
      d.projects.find((p) => p.id === t.projectId)!.status = "archived";
      d.timers = [{ userId: d.settings.currentUserId, taskId: "t1", startedAt: "2026-12-17T08:00:00.000Z" }];
    });
    const stop = await screen.findByRole("button", { name: "Stop timer" });
    expect(stop).toBeEnabled();
    fireEvent.click(stop);
    expect(getData()!.timers).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Start timer" })).toBeDisabled();
  });

  it("deletes the task after confirm and navigates to /tasks", async () => {
    setup();
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Delete task" })); });
    const dialog = await screen.findByRole("dialog", { name: "Delete task?" });
    await act(async () => { fireEvent.click(within(dialog).getByRole("button", { name: "Delete task" })); });
    expect(nav.push).toHaveBeenCalledWith("/tasks");
    expect(getData()!.tasks.find((t) => t.id === "t1")).toBeUndefined();
    expect(await screen.findByText("Undo")).toBeInTheDocument();
  });
});

describe("subtasks", () => {
  it("shows progress and supports toggle, add, rename, move and delete", async () => {
    setup();
    expect(await screen.findByTestId("subtask-progress")).toHaveTextContent("1/3");
    fireEvent.click(screen.getByLabelText('Mark "Review" done'));
    expect(screen.getByTestId("subtask-progress")).toHaveTextContent("2/3");

    fireEvent.change(screen.getByLabelText("New subtask"), { target: { value: "Celebrate" } });
    fireEvent.click(screen.getByRole("button", { name: "Add subtask" }));
    expect(task().subtasks.map((s) => s.title)).toEqual(["Draft", "Review", "Ship", "Celebrate"]);

    const input = screen.getByLabelText('Rename subtask "Ship"');
    fireEvent.change(input, { target: { value: "Ship it" } });
    fireEvent.blur(input);
    expect(task().subtasks[2]!.title).toBe("Ship it");

    expect(screen.getByLabelText('Move "Draft" up')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Move "Draft" down'));
    expect(task().subtasks.map((s) => s.title).slice(0, 2)).toEqual(["Review", "Draft"]);

    fireEvent.click(screen.getByLabelText('Delete subtask "Celebrate"'));
    expect(task().subtasks).toHaveLength(3);
    expect(await screen.findByText("Subtask deleted")).toBeInTheDocument();
  });
});

describe("comments", () => {
  it("adds a comment rendered as markdown, and only offers delete on own comments", async () => {
    setup(undefined, "t3"); // c1 by u2, c2 by u1 (current user)
    expect(await screen.findByText(/Repro on iPhone SE/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Delete comment" })).toHaveLength(1);

    fireEvent.change(screen.getByLabelText("New comment"), { target: { value: "this is **bold**" } });
    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));
    const added = getData()!.comments.filter((c) => c.taskId === "t3");
    expect(added.at(-1)!.body).toBe("this is **bold**");
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getAllByRole("button", { name: "Delete comment" })).toHaveLength(2);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete comment" })[0]!);
    expect(getData()!.comments.some((c) => c.id === "c2")).toBe(false);
    expect(getData()!.comments.some((c) => c.id === "c1")).toBe(true);
  });

  it("does not add an empty comment", async () => {
    setup(undefined, "t3");
    expect(await screen.findByRole("button", { name: "Add comment" })).toBeDisabled();
  });
});

describe("time tracking", () => {
  const form = () => screen.getByRole("form", { name: "Log time" });

  it("validates manual entries", async () => {
    setup();
    await screen.findByRole("form", { name: "Log time" });
    const before = task().timeEntries.length;
    for (const bad of ["", "0", "1.5", "-3"]) {
      fireEvent.change(within(form()).getByLabelText("Minutes"), { target: { value: bad } });
      fireEvent.click(within(form()).getByRole("button", { name: "Log time" }));
      expect(screen.getByText("Minutes must be a whole number of at least 1")).toBeInTheDocument();
    }
    fireEvent.change(within(form()).getByLabelText("Minutes"), { target: { value: "30" } });
    fireEvent.change(within(form()).getByLabelText("Date"), { target: { value: "" } });
    fireEvent.click(within(form()).getByRole("button", { name: "Log time" }));
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    expect(task().timeEntries).toHaveLength(before);

    fireEvent.change(within(form()).getByLabelText("Date"), { target: { value: "2026-12-10" } });
    fireEvent.change(within(form()).getByLabelText("Note"), { target: { value: "pairing" } });
    fireEvent.click(within(form()).getByRole("button", { name: "Log time" }));
    expect(task().timeEntries).toHaveLength(before + 1);
    expect(task().timeEntries.at(-1)).toMatchObject({ minutes: 30, note: "pairing" });
    expect(screen.queryByText("Minutes must be a whole number of at least 1")).toBeNull();
  });

  it("shows total vs estimate and starts/stops the user's timer", async () => {
    setup((d) => {
      const t = d.tasks.find((x) => x.id === "t1")!;
      t.estimateHours = 6;
      t.timeEntries = [{ id: "e1", userId: "u1", startedAt: "2026-12-10T12:00:00.000Z", minutes: 135 }];
      d.timers = [];
    });
    expect(await screen.findByTestId("time-total")).toHaveTextContent("2h 15m of 6h");
    fireEvent.click(screen.getByRole("button", { name: "Start timer" }));
    expect(getData()!.timers).toHaveLength(1);
    expect(getData()!.timers![0]).toMatchObject({ userId: "u1", taskId: "t1" });
    fireEvent.click(screen.getByRole("button", { name: "Stop timer" }));
    expect(getData()!.timers).toHaveLength(0);
    expect(task().timeEntries).toHaveLength(2);
  });
});
