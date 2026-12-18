"use client";
import { useEffect, useState } from "react";
import { now } from "./clock";

/** Re-renders every `ms` and returns the current Date (for relative times and timers). */
export function useNow(ms = 30000): Date {
  const [n, setN] = useState(() => now());
  useEffect(() => {
    const id = setInterval(() => setN(now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return n;
}
