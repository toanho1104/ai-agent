import { describe, expect, it, vi } from "vitest";
vi.mock("../../src/repositories/orderRepository.js", () => ({ findOrderById: vi.fn(), insertOrder: vi.fn(async (o) => o), listOrdersOfUser: vi.fn(), setOrderStatus: vi.fn() }));
vi.mock("../../src/repositories/productRepository.js", () => ({ takeStock: vi.fn(async () => true), findProductById: vi.fn(async (id) => ({ id, name: "Pen", priceCents: 150, stock: 9 })) }));
vi.mock("../../src/repositories/userRepository.js", () => ({ findUserById: vi.fn(async (id) => ({ id, email: "a@b.c", name: "A", role: "customer" })) }));
import { orderTotal, placeOrder } from "../../src/services/orderService.js";

describe("orderService", () => {
  it("prices lines from the catalogue", async () => {
    const o = await placeOrder("usr_1", [{ productId: "prd_1", quantity: 2 }]);
    expect(orderTotal(o)).toBe(300);
  });
  it("gives 5% off from ten items", () => {
    expect(orderTotal({ id: "o", userId: "u", status: "open", createdAt: "", lines: [{ productId: "p", quantity: 10, unitCents: 100 }] })).toBe(950);
  });
});
