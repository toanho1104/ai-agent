"use client";
import { useUI } from "@/components/ui-state";
import type { Project } from "@/lib/types";
import { useActions } from "@/store/actions";

/** Archive/unarchive behind a confirmation dialog. */
export function useProjectArchive() {
  const ui = useUI();
  const actions = useActions();
  return async (p: Project) => {
    const archive = p.status === "active";
    const ok = await ui.confirm({
      title: archive ? "Archive project?" : "Unarchive project?",
      message: archive
        ? `"${p.name}" becomes read-only: no new tasks and the board is disabled. You can unarchive it later.`
        : `"${p.name}" becomes editable again.`,
      confirmLabel: archive ? "Archive" : "Unarchive",
      tone: archive ? "danger" : "primary",
    });
    if (ok) actions.setProjectArchived(p.id, archive);
  };
}
