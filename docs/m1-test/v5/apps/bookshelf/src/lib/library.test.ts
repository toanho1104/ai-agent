import { describe, expect, it } from "vitest";
import { seed } from "../data/seed.ts";
import { available, borrow, giveBack, renew } from "./library.ts";

const lib = seed(); const ann = lib.members[1]; const lena = lib.members[0];
describe("lending rules", () => {
  it("lends for 21 days", () => { const r = borrow(lib, ann, ann.id, "b3", "2026-12-17"); expect(r.ok && r.library.loans.at(-1)?.dueOn).toBe("2027-01-07"); });
  it("refuses a fourth book", () => { let l = lib; for (const b of ["b3", "b4"]) { const r = borrow(l, ann, ann.id, b, "2026-12-17"); if (r.ok) l = r.library; } expect(borrow(l, ann, ann.id, "b5", "2026-12-17").ok).toBe(false); });
  it("members act only for themselves", () => { expect(borrow(lib, ann, lib.members[2].id, "b3", "2026-12-17").ok).toBe(false); expect(borrow(lib, lena, lib.members[2].id, "b3", "2026-12-17").ok).toBe(false); });
  it("renews once, from the due date", () => { const r = renew(lib, ann, "l1", "2026-12-17"); expect(r.ok && r.library.loans[0].dueOn).toBe("2027-01-05"); expect(r.ok && renew(r.library, ann, "l1", "2026-12-17").ok).toBe(false); });
  it("a returned copy is available again", () => { const r = giveBack(lib, ann, "l1", "2026-12-17"); expect(r.ok && available(r.library, r.library.books[0])).toBe(1); });
});
