/** A length of time in whole milliseconds. */
export type Millis = number;
export type Unit = "ms" | "s" | "m" | "h" | "d" | "w";
export interface Part { unit: Unit; value: number; }
export interface FormatOptions { largest?: number; units?: Unit[]; long?: boolean; }
