"use client";
import type { ReactNode } from "react";
import { Spinner } from "@/components/ui";
import { useAppData } from "@/lib/store";
import type { AppData } from "@/lib/types";

/** Renders children once AppData has been loaded from localStorage. */
export function Loaded({ children }: { children: (data: AppData) => ReactNode }) {
  const data = useAppData();
  if (!data) return <div className="flex justify-center py-12"><Spinner /></div>;
  return <>{children(data)}</>;
}
