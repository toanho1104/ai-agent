import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import type { AppData, Task } from "@/lib/types";
import { getData, resetStoreForTests } from "@/store/store";

const nav = vi.hoisted(() => ({ id: "p1" }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/projects/x/board",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({ id: nav.id }),
  useSearchParams: () => new URLSearchParams(""),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { BoardView } from "./BoardView";

afterEach(cleanup);

function seed(mut?: (d: AppData, pid: string) => void) {
  localStorage.clear();
  resetStoreForTests();
  const d = structuredClone(createSeedData());
  const project = d.projects.find((p) => p.status === "active")!;
  nav.id = project.id;
  // varied fixtures: three tasks in this project, in todo / todo / review
  const mine = d.tasks.filter((t) => t.projectId === project.id);
  mine.forEach((t, i) => { t.status = i === 0 ? "todo" : i === 1 ? "todo" : "review"; t.order = i < 2 ? i : 0; });
  mut?.(d, project.id);
  localStorage.setItem("teamdesk:data", JSON.stringify(d));
  return { project, mine: mine.slice(0, 3) as Task[] };
}
const renderBoard = async () => {
  render(<AppProviders><BoardView /></AppProviders>);
  await screen.findByRole("region", { name: "To do column" });
};

beforeEach(() => { resetStoreForTests(); });

describe("BoardView", () => {
  it("renders four columns with counts", async () => {
    seed();
    await renderBoard();
    for (const n of ["To do", "In progress", "Review", "Done"]) expect(screen.getByRole("region", { name: `${n} column` })).toBeInTheDocument();
  });

  it("moves a card to another column via the Move menu", async () => {
    const { mine } = seed();
    await renderBoard();
    const first = mine[0]!;
    fireEvent.click(screen.getByRole("button", { name: `Move ${first.title}` }));
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: "Move to Done" })); });
    expect(getData()!.tasks.find((t) => t.id === first.id)!.status).toBe("done");
    expect(within(screen.getByRole("region", { name: "Done column" })).getByText(first.title)).toBeInTheDocument();
  });

  it("moves a card down and up within its column", async () => {
    const { mine } = seed();
    await renderBoard();
    const [a, b] = [mine[0]!, mine[1]!];
    fireEvent.click(screen.getByRole("button", { name: `Move ${a.title}` }));
    expect(screen.getByRole("menuitem", { name: "Move up" })).toBeDisabled();
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: "Move down" })); });
    const order = (id: string) => getData()!.tasks.find((t) => t.id === id)!.order;
    expect(order(a.id)).toBeGreaterThan(order(b.id));
    fireEvent.click(screen.getByRole("button", { name: `Move ${a.title}` }));
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: "Move up" })); });
    expect(order(a.id)).toBeLessThan(order(b.id));
  });

  it("disables DnD, menu and + for an archived project", async () => {
    const { mine } = seed((d, pid) => { d.projects.find((p) => p.id === pid)!.status = "archived"; });
    await renderBoard();
    expect(screen.getByText(/This project is archived/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add task to To do" })).toBeDisabled();
    expect(screen.getByRole("button", { name: new RegExp(`Move ${mine[0]!.title}`) })).toBeDisabled();
    expect(document.querySelector(`[data-card-id="${mine[0]!.id}"]`)).toHaveAttribute("draggable", "false");
  });

  it("shows not found for an unknown project", async () => {
    seed();
    nav.id = "nope";
    render(<AppProviders><BoardView /></AppProviders>);
    expect(await screen.findByText("Project not found")).toBeInTheDocument();
  });
});
