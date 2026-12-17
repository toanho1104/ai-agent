import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import type { AppData, Role } from "@/lib/types";
import { dispatch, getData, resetStoreForTests } from "@/store/store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/team",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(""),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { ActivityView } from "./ActivityView";
import { ReportsView } from "./ReportsView";
import { TeamView } from "./TeamView";

afterEach(cleanup);
beforeEach(() => { resetStoreForTests(); });

function seed(role: Role, mut?: (d: AppData) => void) {
  localStorage.clear();
  resetStoreForTests();
  const d = structuredClone(createSeedData());
  const me = d.users.find((u) => u.id === d.settings.currentUserId)!;
  me.role = role;
  if (role !== "owner" && !d.users.some((u) => u.role === "owner" && u.id !== me.id)) d.users.find((u) => u.id !== me.id)!.role = "owner";
  mut?.(d);
  localStorage.setItem("teamdesk:data", JSON.stringify(d));
  return d;
}
const renderIt = (ui: React.ReactElement) => render(<AppProviders>{ui}</AppProviders>);

describe("TeamView", () => {
  it("manager sees controls", async () => {
    const d = seed("owner");
    renderIt(<TeamView />);
    expect(await screen.findByRole("button", { name: "Add member" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: `Role for ${d.users[1]!.name}` })).toBeInTheDocument();
  });

  it("non-manager sees a read-only list", async () => {
    seed("member");
    renderIt(<TeamView />);
    await screen.findByRole("list", { name: "Team members" });
    expect(screen.queryByRole("button", { name: "Add member" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
    expect(screen.getByText(/Only owners and admins/)).toBeInTheDocument();
  });

  it("validates the add-member form and rejects duplicate emails case-insensitively", async () => {
    const d = seed("owner");
    renderIt(<TeamView />);
    fireEvent.click(await screen.findByRole("button", { name: "Add member" }));
    const dlg = screen.getByRole("dialog", { name: "Add member", hidden: true });
    fireEvent.click(within(dlg).getByRole("button", { name: "Add member", hidden: true }));
    expect(within(dlg).getByText("Name is required")).toBeInTheDocument();
    expect(within(dlg).getByText("Enter a valid email address")).toBeInTheDocument();
    fireEvent.change(within(dlg).getByLabelText("Name"), { target: { value: "New Person" } });
    fireEvent.change(within(dlg).getByLabelText("Email"), { target: { value: d.users[0]!.email.toUpperCase() } });
    fireEvent.click(within(dlg).getByRole("button", { name: "Add member", hidden: true }));
    expect(within(dlg).getByText("This email is already in use")).toBeInTheDocument();
    fireEvent.change(within(dlg).getByLabelText("Email"), { target: { value: "new.person@example.com" } });
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Add member", hidden: true })); });
    expect(getData()!.users.some((u) => u.email === "new.person@example.com")).toBe(true);
  });

  it("confirm text states how many tasks will be unassigned, then removes", async () => {
    const d = seed("owner");
    const target = d.users.find((u) => u.id !== d.settings.currentUserId && u.role !== "owner")!;
    const n = d.tasks.filter((t) => t.assigneeId === target.id).length;
    renderIt(<TeamView />);
    fireEvent.click(await screen.findByRole("button", { name: `Remove ${target.name}` }));
    expect(await screen.findByText(new RegExp(`${n} tasks? \\(including completed\\) will be unassigned`))).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Remove member" })); });
    expect(getData()!.users.some((u) => u.id === target.id)).toBe(false);
    expect(getData()!.tasks.some((t) => t.assigneeId === target.id)).toBe(false);
  });

  it("cannot remove self; last owner role is locked", async () => {
    const d = seed("owner", (x) => { x.users.forEach((u) => { if (u.id !== x.settings.currentUserId && u.role === "owner") u.role = "admin"; }); });
    const me = d.users.find((u) => u.id === d.settings.currentUserId)!;
    renderIt(<TeamView />);
    expect(await screen.findByRole("button", { name: `Remove ${me.name}` })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: `Role for ${me.name}` })).toBeDisabled();
    expect(screen.getByText("Always one owner")).toBeInTheDocument();
  });
});

describe("ActivityView", () => {
  it("lists newest first and filters by type and project", async () => {
    const d = seed("owner", (x) => {
      x.activity = [
        { id: "a1", type: "task.created", actorId: x.users[0]!.id, projectId: x.projects[0]!.id, taskId: null, message: "OLDEST created", at: "2026-01-01T10:00:00.000Z" },
        { id: "a2", type: "comment.created", actorId: x.users[0]!.id, projectId: x.projects[1]!.id, taskId: null, message: "NEWEST commented", at: "2026-02-01T10:00:00.000Z" },
      ];
    });
    renderIt(<ActivityView />);
    const list = await screen.findByRole("list", { name: "Activity log" });
    const items = within(list).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("NEWEST commented");
    fireEvent.change(screen.getByLabelText("Filter by type"), { target: { value: "tasks" } });
    expect(screen.queryByText("NEWEST commented")).toBeNull();
    expect(screen.getByText("OLDEST created")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filter by type"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Filter by project"), { target: { value: d.projects[1]!.id } });
    expect(screen.queryByText("OLDEST created")).toBeNull();
    fireEvent.change(screen.getByLabelText("Filter by type"), { target: { value: "labels" } });
    expect(screen.getByText("No activity matches these filters")).toBeInTheDocument();
  });

  it("does not crash on an invalid timestamp and groups the new activity types", async () => {
    seed("owner", (x) => { x.activity = []; });
    renderIt(<ActivityView />);
    await screen.findByText("No activity yet");
    await act(async () => {
      dispatch((x) => ({
        ...x,
        activity: [
          { id: "b1", type: "member.updated", actorId: x.users[0]!.id, projectId: null, taskId: null, message: "ROLE changed", at: "not-a-date" },
          { id: "b2", type: "comment.deleted", actorId: x.users[0]!.id, projectId: null, taskId: null, message: "COMMENT deleted", at: "2026-02-01T10:00:00.000Z" },
        ],
      }));
    });
    expect(screen.getByText("ROLE changed")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filter by type"), { target: { value: "members" } });
    expect(screen.getByText("ROLE changed")).toBeInTheDocument();
    expect(screen.queryByText("COMMENT deleted")).toBeNull();
    fireEvent.change(screen.getByLabelText("Filter by type"), { target: { value: "comments" } });
    expect(screen.getByText("COMMENT deleted")).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    seed("owner", (x) => { x.activity = []; });
    renderIt(<ActivityView />);
    expect(await screen.findByText("No activity yet")).toBeInTheDocument();
  });
});

describe("ReportsView", () => {
  it("project filter changes the numbers and rows", async () => {
    const d = seed("owner");
    renderIt(<ReportsView />);
    const table = await screen.findByRole("table", { name: "By project" });
    const all = within(table).getAllByRole("row").length;
    expect(all).toBe(d.projects.length + 1);
    fireEvent.change(screen.getByLabelText("Filter by project"), { target: { value: d.projects[0]!.id } });
    const rows = within(screen.getByRole("table", { name: "By project" })).getAllByRole("row");
    expect(rows).toHaveLength(2);
    const total = d.tasks.filter((t) => t.projectId === d.projects[0]!.id).length;
    expect(within(rows[1]!).getAllByRole("cell")[1]).toHaveTextContent(String(total));
    expect(within(rows[1]!).getByRole("progressbar")).toBeInTheDocument();
  });

  it("exports teamdesk-report.csv and revokes the URL", async () => {
    seed("owner");
    const create = vi.fn(() => "blob:x");
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    renderIt(<ReportsView />);
    fireEvent.click(await screen.findByRole("button", { name: "Export CSV" }));
    expect(create).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith("blob:x");
    click.mockRestore();
  });
});
