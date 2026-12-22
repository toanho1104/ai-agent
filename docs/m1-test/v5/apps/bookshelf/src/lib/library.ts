import { addDays } from "./clock.ts";
import type { Book, Day, ID, Library, Loan, Member, Result } from "./types.ts";

export const LOAN_DAYS = 21;
export const RENEW_DAYS = 14;
export const MAX_LOANS = 3;

export const openLoans = (lib: Library): Loan[] => lib.loans.filter((l) => l.returnedOn === null);
export const loansOf = (lib: Library, memberId: ID): Loan[] => openLoans(lib).filter((l) => l.memberId === memberId);
export const isOverdue = (loan: Loan, day: Day): boolean => loan.returnedOn === null && loan.dueOn < day;
export function available(lib: Library, book: Book): number { return book.copies - openLoans(lib).filter((l) => l.bookId === book.id).length; }
const fail = (error: string): Result => ({ ok: false, error });

/** `actor` borrows `bookId` for `memberId`. Members act only for themselves. */
export function borrow(lib: Library, actor: Member, memberId: ID, bookId: ID, day: Day): Result {
  const book = lib.books.find((b) => b.id === bookId); const member = lib.members.find((m) => m.id === memberId);
  if (!book || !member) return fail("Unknown book or member.");
  if (actor.role !== "librarian" && actor.id !== memberId) return fail("You can only borrow for yourself.");
  const mine = loansOf(lib, memberId);
  if (mine.some((l) => isOverdue(l, day))) return fail("Return your overdue books first.");
  if (mine.length >= MAX_LOANS) return fail(`You already have ${MAX_LOANS} books.`);
  if (mine.some((l) => l.bookId === bookId)) return fail("You already have this book.");
  if (available(lib, book) < 1) return fail("No copy is available right now.");
  const loan: Loan = { id: `l${lib.loans.length + 1}`, bookId, memberId, borrowedOn: day, dueOn: addDays(day, LOAN_DAYS), renewed: false, returnedOn: null };
  return { ok: true, library: { ...lib, loans: [...lib.loans, loan] } };
}

export function giveBack(lib: Library, actor: Member, loanId: ID, day: Day): Result {
  const loan = lib.loans.find((l) => l.id === loanId);
  if (!loan || loan.returnedOn !== null) return fail("This loan is not open.");
  if (actor.role !== "librarian" && actor.id !== loan.memberId) return fail("You can only return your own books.");
  return { ok: true, library: { ...lib, loans: lib.loans.map((l) => (l.id === loanId ? { ...l, returnedOn: day } : l)) } };
}

/** One renewal per loan: 14 more days counted from the due date. Not for overdue loans. */
export function renew(lib: Library, actor: Member, loanId: ID, day: Day): Result {
  const loan = lib.loans.find((l) => l.id === loanId);
  if (!loan || loan.returnedOn !== null) return fail("This loan is not open.");
  if (actor.role !== "librarian" && actor.id !== loan.memberId) return fail("You can only renew your own books.");
  if (loan.renewed) return fail("This loan was already renewed once.");
  if (isOverdue(loan, day)) return fail("An overdue loan cannot be renewed.");
  return { ok: true, library: { ...lib, loans: lib.loans.map((l) => (l.id === loanId ? { ...l, renewed: true, dueOn: addDays(l.dueOn, RENEW_DAYS) } : l)) } };
}

export function addBook(lib: Library, actor: Member, title: string, author: string, copies: number): Result {
  if (actor.role !== "librarian") return fail("Only librarians can add books.");
  if (!title.trim() || copies < 1) return fail("A book needs a title and at least one copy.");
  return { ok: true, library: { ...lib, books: [...lib.books, { id: `b${lib.books.length + 1}`, title: title.trim(), author: author.trim(), copies }] } };
}

/** A book can be removed only when no copy is out. */
export function removeBook(lib: Library, actor: Member, bookId: ID): Result {
  if (actor.role !== "librarian") return fail("Only librarians can remove books.");
  if (openLoans(lib).some((l) => l.bookId === bookId)) return fail("Copies of this book are still on loan.");
  return { ok: true, library: { ...lib, books: lib.books.filter((b) => b.id !== bookId) } };
}
