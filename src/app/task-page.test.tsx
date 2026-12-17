import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmProvider, DataProvider } from "@/components/app/context";
import { ToastProvider } from "@/components/ui";
import { createSeedData } from "@/data/seed";
import TaskPage from "./tasks/[id]/page";

let id = "t3";
vi.mock("next/navigation", () => ({ useParams: () => ({ id }), useRouter: () => ({ push: vi.fn() }) }));
const show = () => render(<ToastProvider><DataProvider value={createSeedData()}><ConfirmProvider><TaskPage /></ConfirmProvider></DataProvider></ToastProvider>);

describe("task page", () => {
  it("shows details, subtasks and comments", () => {
    show();
    expect(screen.getByLabelText("Title")).toHaveValue("Fix navbar overflow on mobile");
    expect(screen.getByText("Comments (2)")).toBeInTheDocument();
    expect(screen.getByText("@Linh")).toBeInTheDocument();
  });
  it("shows not-found for unknown ids", () => {
    id = "nope";
    show();
    expect(screen.getByText("Task not found")).toBeInTheDocument();
  });
});
