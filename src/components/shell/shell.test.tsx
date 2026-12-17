import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetStoreForTests } from "@/store/store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/tasks",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "./AppProviders";
import { AppShell } from "./AppShell";

beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
});

describe("app shell", () => {
  it("renders the 9 nav links with the active one marked, and opens the palette with Ctrl+K", async () => {
    render(<AppProviders><AppShell><p>content</p></AppShell></AppProviders>);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.querySelectorAll("a")).toHaveLength(9);
    expect(screen.getByRole("link", { name: "Tasks" })).toHaveAttribute("aria-current", "page");
    await act(async () => { fireEvent.keyDown(window, { key: "k", ctrlKey: true }); });
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
  });

  it("shows a recovery toast for corrupt storage", async () => {
    localStorage.setItem("teamdesk:data", "{oops");
    render(<AppProviders><AppShell><p>x</p></AppShell></AppProviders>);
    expect(await screen.findByText("Saved data was unreadable; demo data restored.")).toBeInTheDocument();
  });
});
