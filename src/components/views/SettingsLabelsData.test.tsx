import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import { parseImport } from "@/lib/validate";
import { getData, resetStoreForTests } from "@/store/store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/settings",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({}),
}));
HTMLDialogElement.prototype.showModal ||= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ||= function (this: HTMLDialogElement) { this.removeAttribute("open"); };

import { AppProviders } from "@/components/shell/AppProviders";
import { DataView } from "./DataView";
import { LabelsView } from "./LabelsView";
import { SettingsView } from "./SettingsView";
import { useFmt } from "@/store/hooks";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
  localStorage.setItem("teamdesk:data", JSON.stringify(structuredClone(createSeedData())));
});

function Probe() {
  const f = useFmt();
  return <output aria-label="probe">{f.date("2026-03-04")}</output>;
}

describe("SettingsView", () => {
  it("persists changes and date format drives useFmt", async () => {
    render(<AppProviders><SettingsView /><Probe /></AppProviders>);
    const sel = await screen.findByLabelText("Date format");
    fireEvent.change(sel, { target: { value: "MM/dd/yyyy" } });
    expect(screen.getByLabelText("probe")).toHaveTextContent("03/04/2026");
    expect(getData()!.settings.dateFormat).toBe("MM/dd/yyyy");
    fireEvent.change(screen.getByLabelText("Week starts on"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Theme"), { target: { value: "dark" } });
    expect(getData()!.settings.weekStartsOn).toBe(0);
    expect(getData()!.settings.theme).toBe("dark");
    expect(JSON.parse(localStorage.getItem("teamdesk:data")!).settings.dateFormat).toBe("MM/dd/yyyy");
  });

  it("acting as toasts and avatar color shows a selected state", async () => {
    render(<AppProviders><SettingsView /></AppProviders>);
    const other = getData()!.users[1]!;
    fireEvent.change(await screen.findByLabelText("Acting as"), { target: { value: other.id } });
    expect(await screen.findByText(`Now acting as ${other.name}`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Red" }));
    expect(screen.getByRole("radio", { name: "Red" })).toHaveAttribute("aria-checked", "true");
    expect(getData()!.users.find((u) => u.id === other.id)!.color).toBe("#ef4444");
  });
});

describe("LabelsView", () => {
  it("validates names inline and confirms delete with the usage count", async () => {
    render(<AppProviders><LabelsView /></AppProviders>);
    const d = getData()!;
    const first = d.labels[0]!;
    const input = await screen.findByLabelText("Label name");
    fireEvent.change(input, { target: { value: first.name.toUpperCase() } });
    fireEvent.click(screen.getByRole("button", { name: "Create label" }));
    expect(screen.getByText("A label with this name already exists")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "x".repeat(25) } });
    fireEvent.click(screen.getByRole("button", { name: "Create label" }));
    expect(screen.getByText("Name must be 24 characters or fewer")).toBeInTheDocument();
    expect(getData()!.labels).toHaveLength(d.labels.length);

    const n = d.tasks.filter((t) => t.labelIds.includes(first.id)).length;
    fireEvent.click(screen.getByRole("button", { name: `Delete label ${first.name}` }));
    const dialog = await screen.findByText(new RegExp(`^${n} tasks? (uses|use) this label`));
    expect(dialog).toBeInTheDocument();
    await act(async () => { fireEvent.click(within(dialog.closest("dialog")!).getByRole("button", { name: "Delete label" })); });
    expect(getData()!.labels.some((l) => l.id === first.id)).toBe(false);
  });
});

describe("DataView", () => {
  const upload = async (text: string) => {
    const file = new File([text], "x.json", { type: "application/json" });
    Object.defineProperty(file, "text", { value: () => Promise.resolve(text) });
    const input = await screen.findByLabelText("Import JSON file");
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
  };

  it("invalid import shows errors and changes nothing", async () => {
    render(<AppProviders><DataView /></AppProviders>);
    const before = getData();
    await upload(JSON.stringify({ version: 1, users: [] }));
    const alert = screen.getAllByRole("alert").find((a) => a.textContent)!;
    expect(alert).toHaveTextContent("Import failed");
    expect(screen.queryByRole("button", { name: "Replace data" })).toBeNull();
    expect(getData()).toBe(before);
  });

  it("valid import previews counts and replaces after confirm", async () => {
    render(<AppProviders><DataView /></AppProviders>);
    const next = structuredClone(createSeedData());
    next.tasks = next.tasks.slice(0, 2);
    const ids = new Set(next.tasks.map((t) => t.id));
    next.comments = next.comments.filter((c) => ids.has(c.taskId));
    next.timers = (next.timers ?? []).filter((t) => ids.has(t.taskId));
    await upload(JSON.stringify(next));
    expect(screen.getByText(new RegExp(`${next.users.length} users, ${next.projects.length} projects, 2 tasks`))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Replace data" }));
    const dlg = (await screen.findByText(/Current data will be lost/)).closest("dialog")!;
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Replace data" })); });
    expect(getData()!.tasks).toHaveLength(2);
  });

  it("reset restores demo data after confirm", async () => {
    render(<AppProviders><DataView /></AppProviders>);
    fireEvent.click(await screen.findByRole("button", { name: "Reset to demo data" }));
    const dlg = (await screen.findByText(/cannot be undone/)).closest("dialog")!;
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Reset data" })); });
    expect(await screen.findByText("Demo data restored")).toBeInTheDocument();
  });

  it("export JSON round-trips through parseImport", () => {
    const seed = createSeedData();
    const r = parseImport(JSON.stringify(seed, null, 2));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(seed);
  });
});
