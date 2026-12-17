import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { resetStoreForTests } from "@/store/store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/my-tasks",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(""),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { MyTasksView } from "./MyTasksView";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
});

describe("MyTasksView", () => {
  it("disables Mark done for tasks in archived projects only", async () => {
    const d = structuredClone(createSeedData());
    const me = d.settings.currentUserId;
    const archived = d.tasks.find((t) => t.projectId === "p4")!;
    Object.assign(archived, { status: "todo", assigneeId: me, completedAt: null, title: "Archived thing" });
    const active = d.tasks.find((t) => t.projectId === "p1")!;
    Object.assign(active, { status: "todo", assigneeId: me, completedAt: null, title: "Active thing" });
    localStorage.setItem("teamdesk:data", JSON.stringify(d));
    render(<AppProviders><MyTasksView /></AppProviders>);
    expect(await screen.findByRole("button", { name: "Mark Archived thing done" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mark Active thing done" })).toBeEnabled();
  });
});
