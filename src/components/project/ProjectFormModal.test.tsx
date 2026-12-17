import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { getData, resetStoreForTests } from "@/store/store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/projects",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({}),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { ProjectsView } from "./ProjectsView";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
  localStorage.setItem("teamdesk:data", JSON.stringify(structuredClone(createSeedData())));
});

async function openForm() {
  render(<AppProviders><ProjectsView /></AppProviders>);
  await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "New project" })); });
}
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Create project" }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("ProjectFormModal", () => {
  it("requires a name and focuses it", async () => {
    await openForm();
    type("Key", "ABC");
    submit();
    expect(screen.getByText("Name is required")).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("rejects names over 60 characters", async () => {
    await openForm();
    type("Name", "x".repeat(61));
    type("Key", "ABC");
    submit();
    expect(screen.getByText("Name must be 60 characters or fewer")).toBeInTheDocument();
  });

  it("validates key format and uniqueness", async () => {
    await openForm();
    type("Name", "Alpha");
    type("Key", "A");
    submit();
    expect(screen.getByText("Key must be 2 to 5 uppercase letters")).toBeInTheDocument();
    type("Key", "ABCDEF");
    submit();
    expect(screen.getByText("Key must be 2 to 5 uppercase letters")).toBeInTheDocument();
    const existing = getData()!.projects[0]!.key;
    type("Key", existing);
    submit();
    expect(screen.getByText("This key is already taken")).toBeInTheDocument();
  });

  it("creates a project with lowercase input uppercased", async () => {
    await openForm();
    const before = getData()!.projects.length;
    type("Name", "Alpha");
    type("Key", "zq");
    submit();
    const d = getData()!;
    expect(d.projects).toHaveLength(before + 1);
    expect(d.projects.at(-1)).toMatchObject({ name: "Alpha", key: "ZQ", status: "active" });
  });
});

describe("archive flow", () => {
  it("confirms before archiving and does nothing when cancelled", async () => {
    render(<AppProviders><ProjectsView /></AppProviders>);
    await screen.findAllByRole("button", { name: /^Archive / });
    const first = getData()!.projects.find((p) => p.status === "active")!;
    const btn = await screen.findByRole("button", { name: `Archive ${first.name}` });
    await act(async () => { fireEvent.click(btn); });
    expect(screen.getByText("Archive project?")).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Cancel" })); });
    expect(getData()!.projects.find((p) => p.id === first.id)!.status).toBe("active");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: `Archive ${first.name}` })); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Archive" })); });
    expect(getData()!.projects.find((p) => p.id === first.id)!.status).toBe("archived");
  });
});
