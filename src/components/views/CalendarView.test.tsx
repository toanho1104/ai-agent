import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { resetStoreForTests } from "@/store/store";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  usePathname: () => "/calendar",
  useRouter: () => ({ push, replace: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(""),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { CalendarView } from "./CalendarView";

afterEach(cleanup);
beforeEach(() => {
  push.mockClear();
  localStorage.clear();
  resetStoreForTests();
  const d = structuredClone(createSeedData());
  d.tasks.slice(0, 5).forEach((t) => { t.dueDate = "2026-12-17"; });
  localStorage.setItem("teamdesk:data", JSON.stringify(d));
});

describe("CalendarView", () => {
  it("shows max 3 tasks per day then +N more which reveals the rest", async () => {
    render(<AppProviders><CalendarView /></AppProviders>);
    const cell = (await screen.findByRole("gridcell", { name: /, today$/ }));
    expect(within(cell).getAllByRole("button", { name: /project/ })).toHaveLength(3);
    fireEvent.click(within(cell).getByRole("button", { name: "+2 more" }));
    expect(within(cell).getAllByRole("button", { name: /project/ })).toHaveLength(5);
    fireEvent.click(within(cell).getAllByRole("button", { name: /project/ })[0]!);
    expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/tasks\//));
  });

  it("navigates months and returns to today", async () => {
    render(<AppProviders><CalendarView /></AppProviders>);
    expect(await screen.findByText("December 2026")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("January 2027")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText("December 2026")).toBeInTheDocument();
  });
});
