"use client";
import { Modal } from "@/components/ui";
import type { TaskStatus } from "@/lib/types";

export interface TaskModalOpts { taskId?: string; projectId?: string; dueDate?: string; status?: TaskStatus }

// TODO(Task 4): replace with the real create/edit form.
export function TaskFormModal({ open, onClose, opts }: { open: boolean; onClose: () => void; opts: TaskModalOpts }) {
  return (
    <Modal open={open} onClose={onClose} title={opts.taskId ? "Edit task" : "New task"}>
      <p className="text-muted">Task form coming soon.</p>
    </Modal>
  );
}
