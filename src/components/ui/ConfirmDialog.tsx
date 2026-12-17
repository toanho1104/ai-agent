"use client";
import type { ReactNode } from "react";
import { Button } from "./Button";
import { Modal } from "./Overlay";

export function ConfirmDialog({
  open, title, children, confirmLabel = "Confirm", danger, onConfirm, onCancel,
}: { open: boolean; title: string; children?: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      className="max-w-md"
      footer={<><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button></>}
    >
      <div className="text-sm">{children}</div>
    </Modal>
  );
}
