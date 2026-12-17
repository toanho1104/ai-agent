import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { getData, resetStoreForTests } from "@/store/store";

const nav = vi.hoisted(() => ({ query: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/tasks",
  useRouter: () => ({ push: vi.fn(), replace: nav.replace }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(nav.query),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { TasksTableView } from "./TasksTableView";

afterEach(cleanup);
beforeEach(() => {
  nav.query = "";
  nav.replace.mockClear();
  localStorage.clear();
  resetStoreForTests();
  localStorage.setItem("teamdesk:data", JSON.stringify(structuredClone(createSeedData())));
});

const renderView = async () => {
  render(<AppProviders><TasksTableView /></AppProviders>);
  await screen.findByRole("table", { name: "Tasks" });
};
const bodyRows = () => within(screen.getByRole("table", { name: "Tasks" })).getAllByRole("row").slice(1);

describe("TasksTableView", () => {
  it("shows 20 rows per page with page indicator", async () => {
    await renderView();
    expect(bodyRows()).toHaveLength(20);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/tasks?page=2", { scroll: false });
  });

  it("reads page from the URL and shows the rest", async () => {
    nav.query = "page=2";
    await renderView();
    expect(bodyRows()).toHaveLength(18);
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/tasks", { scroll: false });
  });

  it("toggles sort direction through the URL and exposes aria-sort", async () => {
    await renderView();
    expect(screen.getByRole("columnheader", { name: /Code/ })).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("columnheader", { name: /Title/ })).toHaveAttribute("aria-sort", "none");
    fireEvent.click(within(screen.getByRole("columnheader", { name: /Title/ })).getByRole("button"));
    expect(nav.replace).toHaveBeenLastCalledWith("/tasks?sort=title&dir=asc", { scroll: false });
    cleanup();
    nav.query = "sort=title&dir=asc";
    await renderView();
    expect(screen.getByRole("columnheader", { name: /Title/ })).toHaveAttribute("aria-sort", "ascending");
    fireEvent.click(within(screen.getByRole("columnheader", { name: /Title/ })).getByRole("button"));
    expect(nav.replace).toHaveBeenLastCalledWith("/tasks?sort=title&dir=desc", { scroll: false });
    cleanup();
    nav.query = "sort=title&dir=desc";
    await renderView();
    expect(screen.getByRole("columnheader", { name: /Title/ })).toHaveAttribute("aria-sort", "descending");
  });

  it("selects all on the page and applies a bulk status change", async () => {
    await renderView();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(screen.getByText("20 selected")).toBeInTheDocument();
    await act(async () => { fireEvent.change(screen.getByLabelText("Bulk change status"), { target: { value: "review" } }); });
    const d = getData()!;
    const inReview = d.tasks.filter((t) => t.status === "review").length;
    expect(inReview).toBeGreaterThanOrEqual(20);
  });

  it("bulk delete asks for confirmation", async () => {
    await renderView();
    const before = getData()!.tasks.length;
    fireEvent.click(screen.getAllByRole("checkbox", { name: /^Select [A-Z]+-\d+$/ })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    expect(getData()!.tasks).toHaveLength(before);
    const confirm = await screen.findByRole("button", { name: "Delete" });
    await act(async () => { fireEvent.click(confirm); });
    expect(getData()!.tasks).toHaveLength(before - 1);
  });

  it("shows an empty state with Clear filters when nothing matches", async () => {
    nav.query = "q=zzzzzzzz-no-match";
    render(<AppProviders><TasksTableView /></AppProviders>);
    expect(await screen.findByText("No tasks match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Clear filters" })[0]!);
    expect(nav.replace).toHaveBeenCalledWith("/tasks", { scroll: false });
  });

  it("drops selected rows that leave the filtered view after a bulk change", async () => {
    const d = structuredClone(createSeedData());
    d.tasks.forEach((t) => { t.status = "todo"; });
    localStorage.setItem("teamdesk:data", JSON.stringify(d));
    resetStoreForTests();
    nav.query = "status=todo";
    await renderView();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(screen.getByText("20 selected")).toBeInTheDocument();
    await act(async () => { fireEvent.change(screen.getByLabelText("Bulk change status"), { target: { value: "review" } }); });
    // the 20 tasks now no longer match status=todo; nothing hidden may stay selected
    expect(screen.queryByText(/selected$/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete selected" })).toBeNull();
  });

  it("bulk actions skip tasks in archived projects and report the count", async () => {
    nav.query = "project=p4";
    await renderView();
    const before = structuredClone(getData()!.tasks.filter((t) => t.projectId === "p4"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    await act(async () => { fireEvent.change(screen.getByLabelText("Bulk change status"), { target: { value: "todo" } }); });
    expect(getData()!.tasks.filter((t) => t.projectId === "p4")).toEqual(before);
    expect(await screen.findByText(`${before.length} skipped: archived project`)).toBeInTheDocument();
  });

  it("bulk delete leaves archived-project tasks alone", async () => {
    nav.query = "project=p4";
    await renderView();
    const total = getData()!.tasks.length;
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    expect(getData()!.tasks).toHaveLength(total);
    expect(await screen.findByText(/skipped: archived project/)).toBeInTheDocument();
  });

  it("bulk assignee only assigns project members and reports the rest", async () => {
    nav.query = "project=p1";
    await renderView();
    const p1 = () => getData()!.tasks.filter((t) => t.projectId === "p1");
    const before = p1().map((t) => t.assigneeId);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    // u4 (Bao Le) is not a member of WEB
    const select = screen.getByLabelText("Bulk change assignee");
    const bao = within(select).getByRole("option", { name: /Bao/ }) as HTMLOptionElement;
    await act(async () => { fireEvent.change(select, { target: { value: bao.value } }); });
    expect(p1().map((t) => t.assigneeId)).toEqual(before);
    expect(await screen.findByText(`${before.length} skipped: not a project member`)).toBeInTheDocument();
    // a member is assigned everywhere
    const an = within(select).getByRole("option", { name: /^An/ }) as HTMLOptionElement;
    await act(async () => { fireEvent.change(select, { target: { value: an.value } }); });
    expect(p1().every((t) => t.assigneeId === an.value)).toBe(true);
  });
});
