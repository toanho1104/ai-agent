import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ComponentType, ReactNode } from "react";
import { ConfirmProvider, DataProvider } from "@/components/app/context";
import { ToastProvider } from "@/components/ui";
import { createSeedData } from "@/data/seed";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "p1" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const wrap = (ui: ReactNode) => render(
  <ToastProvider><DataProvider value={createSeedData()}><ConfirmProvider>{ui}</ConfirmProvider></DataProvider></ToastProvider>,
);
const pages: Array<[string, () => Promise<{ default: ComponentType }>, string]> = [
  ["dashboard", () => import("./page"), "Dashboard"],
  ["projects", () => import("./projects/page"), "Projects"],
  ["project", () => import("./projects/[id]/page"), "Website Redesign"],
  ["board", () => import("./projects/[id]/board/page"), "Website Redesign board"],
  ["tasks", () => import("./tasks/page"), "Tasks"],
  ["my tasks", () => import("./my-tasks/page"), "My tasks"],
  ["calendar", () => import("./calendar/page"), "Calendar"],
  ["team", () => import("./team/page"), "Team"],
  ["activity", () => import("./activity/page"), "Activity"],
  ["reports", () => import("./reports/page"), "Reports"],
  ["settings", () => import("./settings/page"), "Settings"],
  ["labels", () => import("./settings/labels/page"), "Labels"],
  ["data", () => import("./settings/data/page"), "Data"],
];

describe("pages render with seed data", () => {
  it.each(pages)("%s", async (_n, load, heading) => {
    HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
    HTMLDialogElement.prototype.close ??= function () { this.open = false; };
    const Page = (await load()).default;
    wrap(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
  });
});
