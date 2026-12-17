import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { resetStoreForTests } from "@/store/store";

const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: nav.push, replace: vi.fn() }),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "./AppProviders";
import { NotificationsBell } from "./NotificationsBell";

afterEach(cleanup);
beforeEach(() => {
  nav.push.mockClear();
  localStorage.clear();
  resetStoreForTests();
});

const open = async (href: string) => {
  const d = structuredClone(createSeedData());
  d.notifications = [{ id: "nx", userId: d.settings.currentUserId, message: "Hello there", href, read: false, at: "2026-12-17T08:00:00.000Z" }];
  // Bypass import validation to simulate stale data; goes straight to the store.
  const { replaceData } = await import("@/store/store");
  localStorage.setItem("teamdesk:data", JSON.stringify(createSeedData()));
  render(<AppProviders><NotificationsBell /></AppProviders>);
  await act(async () => { replaceData(d); });
  fireEvent.click(screen.getByRole("button", { name: /Notifications/ }));
  fireEvent.click(await screen.findByText("Hello there"));
};

describe("NotificationsBell", () => {
  it("navigates to in-app hrefs", async () => {
    await open("/tasks/t1");
    expect(nav.push).toHaveBeenCalledWith("/tasks/t1");
  });
  it("never navigates to non-path hrefs", async () => {
    await open("https://evil.example/x");
    expect(nav.push).not.toHaveBeenCalled();
  });
  it("never navigates to protocol-relative hrefs", async () => {
    await open("//evil.example");
    expect(nav.push).not.toHaveBeenCalled();
  });
});
