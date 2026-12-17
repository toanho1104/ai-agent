import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { emptyFilters, type TaskFilters } from "@/lib/filters";
import { resetStoreForTests } from "@/store/store";

vi.mock("next/navigation", () => ({ usePathname: () => "/tasks", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { TaskFilterBar } from "./TaskFilterBar";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
  localStorage.setItem("teamdesk:data", JSON.stringify(createSeedData()));
});

function renderBar(filters: TaskFilters, setFilters = vi.fn(), lockProject = false) {
  render(<AppProviders><TaskFilterBar filters={filters} setFilters={setFilters} lockProject={lockProject} /></AppProviders>);
  return setFilters;
}

describe("TaskFilterBar", () => {
  it("hides Clear filters until a filter is active, then resets", async () => {
    renderBar(emptyFilters);
    await screen.findByLabelText("Search tasks");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("clears active filters", async () => {
    const set = renderBar({ ...emptyFilters, due: "overdue" });
    fireEvent.click(await screen.findByRole("button", { name: "Clear filters" }));
    expect(set).toHaveBeenCalledWith(emptyFilters);
  });

  it("shows a removable chip for the completed window and Clear filters resets it", async () => {
    const set = renderBar({ ...emptyFilters, status: ["done"], completed: "7d" });
    expect(await screen.findByText("Completed in last 7 days")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove completed filter" }));
    expect(set).toHaveBeenLastCalledWith({ ...emptyFilters, status: ["done"] });
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(set).toHaveBeenLastCalledWith(emptyFilters);
  });

  it("shows no completed chip by default", async () => {
    renderBar(emptyFilters);
    await screen.findByLabelText("Search tasks");
    expect(screen.queryByText("Completed in last 7 days")).toBeNull();
  });

  it("toggles a status through the popover checkbox list", async () => {
    const set = renderBar({ ...emptyFilters, status: ["todo"] });
    fireEvent.click(await screen.findByRole("button", { name: "Status filter" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Review" }));
    expect(set).toHaveBeenCalledWith({ ...emptyFilters, status: ["todo", "review"] });
  });

  it("offers Unassigned and locks the project select", async () => {
    renderBar({ ...emptyFilters, project: "p1" }, vi.fn(), true);
    expect(await screen.findByRole("option", { name: "Unassigned" })).toBeInTheDocument();
    expect(screen.getByLabelText("Project")).toBeDisabled();
  });

  it("with a locked project, Clear is hidden until another filter is active and keeps the project", async () => {
    const { unmount } = render(<AppProviders><TaskFilterBar filters={{ ...emptyFilters, project: "p1" }} setFilters={vi.fn()} lockProject /></AppProviders>);
    await screen.findByLabelText("Search tasks");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    unmount();
    const set = renderBar({ ...emptyFilters, project: "p1", due: "overdue" }, vi.fn(), true);
    fireEvent.click(await screen.findByRole("button", { name: "Clear filters" }));
    expect(set).toHaveBeenCalledWith({ ...emptyFilters, project: "p1" });
  });
});
