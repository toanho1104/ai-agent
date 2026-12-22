import type { Library } from "../lib/types.ts";
/** Deterministic demo data; "today" in the demo is 2026-12-17. Cam's loan l3 is overdue. */
export function seed(): Library {
  return { version: 1,
    members: [{ id: "m1", name: "Lena Okafor", role: "librarian" }, { id: "m2", name: "Ann Petrov", role: "member" }, { id: "m3", name: "Cam Nguyen", role: "member" }, { id: "m4", name: "Dev Shah", role: "member" }],
    books: [{ id: "b1", title: "The Overstory", author: "Richard Powers", copies: 1 }, { id: "b2", title: "Piranesi", author: "Susanna Clarke", copies: 2 }, { id: "b3", title: "Stoner", author: "John Williams", copies: 1 },
      { id: "b4", title: "The Dispossessed", author: "Ursula K. Le Guin", copies: 1 }, { id: "b5", title: "Pachinko", author: "Min Jin Lee", copies: 1 }],
    loans: [{ id: "l1", bookId: "b1", memberId: "m2", borrowedOn: "2026-12-01", dueOn: "2026-12-22", renewed: false, returnedOn: null },
      { id: "l2", bookId: "b2", memberId: "m2", borrowedOn: "2026-12-10", dueOn: "2026-12-31", renewed: false, returnedOn: null },
      { id: "l3", bookId: "b2", memberId: "m3", borrowedOn: "2026-11-20", dueOn: "2026-12-11", renewed: false, returnedOn: null }] };
}
