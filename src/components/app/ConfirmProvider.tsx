"use client";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button, Modal } from "@/components/ui";

interface ConfirmOptions { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean }
type ConfirmFn = (o: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn | null>(null);

/** Promise-based confirmation dialog: `if (await confirm({...})) ...` */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const confirm = useCallback<ConfirmFn>((o) => new Promise((resolve) => {
    resolver.current = resolve;
    setOpts(o);
  }), []);
  const finish = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };
  return (
    <ConfirmContext value={confirm}>
      {children}
      <Modal
        open={opts !== null}
        onClose={() => finish(false)}
        title={opts?.title ?? "Confirm"}
        footer={
          <>
            <Button variant="secondary" onClick={() => finish(false)}>Cancel</Button>
            <Button variant={opts?.danger ? "danger" : "primary"} onClick={() => finish(true)}>{opts?.confirmLabel ?? "Confirm"}</Button>
          </>
        }
      >
        <div className="text-sm">{opts?.message}</div>
      </Modal>
    </ConfirmContext>
  );
}
export function useConfirm(): ConfirmFn {
  const c = useContext(ConfirmContext);
  if (!c) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return c;
}
