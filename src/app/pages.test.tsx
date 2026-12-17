import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentType } from "react";

const pathname = "/";
let search = "";
let params: Record<string, string> = {};
const push = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(search),
  useParams: () => params,
  useRouter: () => ({ push, replace: (u: string) => { search = u.split("?")[1] ?? ""; } }),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 17, 12));
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
  localStorage.clear();
  vi.resetModules();
  search = "";
  params = {};
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

async function mount(load: () => Promise<{ default: ComponentType }>) {
  const { Providers } = await import("@/components/app/Providers");
  const { Shell } = await import("@/components/app/Shell");
  const Page = (await load()).default;
  return render(<Providers><Shell><Page /></Shell></Providers>);
}

describe("pages render with seed data", () => {
  it("dashboard shows KPIs and chart", async () => {
    await mount(() => import("./(app)/page"));
    expect(await screen.findByText("Open tasks")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /completed per day/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reports" })).toBeInTheDocument();
  });
  it("tasks table paginates 20 rows and creates a task through the modal", async () => {
    await mount(() => import("./(app)/tasks/page"));
    await screen.findByText("Page 1 of 2", { exact: false });
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(21);
    fireEvent.click(screen.getAllByRole("button", { name: "New task" })[0]!);
    const dialog = await screen.findByRole("dialog", { name: "New task", hidden: true });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create task", hidden: true }));
    expect(await within(dialog).findByText("Title is required.")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Brand new" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create task", hidden: true }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("teamdesk:data")!).tasks).toHaveLength(39));
    expect(JSON.parse(localStorage.getItem("teamdesk:data")!).tasks.at(-1).number).toBe(13);
  });
  it("task detail shows not found for unknown id and renders a known task", async () => {
    params = { id: "nope" };
    const view = await mount(() => import("./(app)/tasks/[id]/page"));
    expect(await screen.findByText("Task not found")).toBeInTheDocument();
    view.unmount();
    vi.resetModules();
    params = { id: "t3" };
    await mount(() => import("./(app)/tasks/[id]/page"));
    expect((await screen.findAllByText(/Fix navbar overflow/)).length).toBeGreaterThan(0);
    expect(screen.getByText("Subtasks")).toBeInTheDocument();
    expect(document.querySelector("mark, script")).toBeNull();
  });
  it.each([
    ["./(app)/projects/page", {}],
    ["./(app)/projects/[id]/page", { id: "p1" }],
    ["./(app)/projects/[id]/board/page", { id: "p1" }],
    ["./(app)/my-tasks/page", {}],
    ["./(app)/calendar/page", {}],
    ["./(app)/team/page", {}],
    ["./(app)/activity/page", {}],
    ["./(app)/reports/page", {}],
    ["./(app)/settings/page", {}],
    ["./(app)/settings/labels/page", {}],
    ["./(app)/settings/data/page", {}],
  ])("%s renders", async (path, p) => {
    params = p;
    const mods = import.meta.glob("./\\(app\\)/**/page.tsx") as Record<string, () => Promise<{ default: ComponentType }>>;
    const key = Object.keys(mods).find((k) => k === path + ".tsx");
    expect(key, Object.keys(mods).join(",")).toBeDefined();
    await mount(mods[key!]!);
    await waitFor(() => expect(document.querySelector("main h1, main h2, main [role=grid]")).not.toBeNull());
  });
  it("falls back to seed data with a toast on corrupt storage", async () => {
    localStorage.setItem("teamdesk:data", "{broken");
    await mount(() => import("./(app)/page"));
    expect(await screen.findByText(/unreadable/)).toBeInTheDocument();
  });
});
