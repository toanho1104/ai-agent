import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetStoreForTests } from "@/store/store";

const nav = vi.hoisted(() => ({ path: "/tasks" }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.path,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "./AppProviders";
import { AppShell } from "./AppShell";

afterEach(cleanup);
beforeEach(() => {
  nav.path = "/tasks";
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

  describe("mobile sidebar overlay", () => {
    const ui = () => <AppProviders><AppShell><p>content</p></AppShell></AppProviders>;
    const menuBtn = () => screen.getByRole("button", { name: "Open menu" });

    it("closes on Esc", () => {
      render(ui());
      fireEvent.click(menuBtn());
      expect(menuBtn()).toHaveAttribute("aria-expanded", "true");
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(menuBtn()).toHaveAttribute("aria-expanded", "false");
    });

    it("stays open when Esc is pressed while the command palette is open above it", async () => {
      render(ui());
      fireEvent.click(menuBtn());
      await act(async () => { fireEvent.keyDown(window, { key: "k", ctrlKey: true }); });
      fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
      expect(menuBtn()).toHaveAttribute("aria-expanded", "true");
    });

    it("does not reopen when navigating away and back to the same path", () => {
      const { rerender } = render(ui());
      fireEvent.click(menuBtn());
      expect(menuBtn()).toHaveAttribute("aria-expanded", "true");
      nav.path = "/calendar";
      rerender(ui());
      expect(menuBtn()).toHaveAttribute("aria-expanded", "false");
      nav.path = "/tasks";
      rerender(ui());
      expect(menuBtn()).toHaveAttribute("aria-expanded", "false");
    });
  });
});
