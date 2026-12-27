import { describe, expect, it, vi } from "vitest";
vi.mock("../../src/repositories/userRepository.js", () => ({ findUserById: vi.fn(async () => undefined), insertUser: vi.fn(async (u) => u), listUsers: vi.fn() }));
import { getUser, registerUser } from "../../src/services/userService.js";

describe("userService", () => {
  it("404s on a missing user", async () => { await expect(getUser("x")).rejects.toThrow("User not found"); });
  it("lowercases the email", async () => { expect((await registerUser({ email: "A@B.C", name: " A " })).email).toBe("a@b.c"); });
});
