export type ID = string;
/** Calendar day "YYYY-MM-DD". */
export type Day = string;
export type Role = "librarian" | "member";
export interface Member { id: ID; name: string; role: Role }
export interface Book { id: ID; title: string; author: string; copies: number }
export interface Loan { id: ID; bookId: ID; memberId: ID; borrowedOn: Day; dueOn: Day; renewed: boolean; returnedOn: Day | null }
export interface Library { version: 1; members: Member[]; books: Book[]; loans: Loan[] }
export type Result = { ok: true; library: Library } | { ok: false; error: string };
