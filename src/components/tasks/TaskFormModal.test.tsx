import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/components/ui";
import { TaskFormModal } from "./TaskFormModal";
import { replaceData } from "@/lib/store";
import { createSeedData } from "@/data/seed";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute("open"); };
  replaceData(createSeedData());
});

describe("TaskFormModal", () => {
  it("shows inline errors for empty title and project, and creates nothing", async () => {
    const onClose = vi.fn();
    render(<ToastProvider><TaskFormModal open onClose={onClose} opts={{}} /></ToastProvider>);
    await userEvent.click(screen.getByRole("button", { name: "Create task" }));
    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(screen.getByText("Project is required")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
