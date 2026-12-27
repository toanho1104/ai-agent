export interface User { id: string; email: string; name: string; role: "admin" | "customer"; }
export interface Product { id: string; name: string; priceCents: number; stock: number; }
export interface OrderLine { productId: string; quantity: number; unitCents: number; }
export interface Order { id: string; userId: string; lines: OrderLine[]; status: "open" | "paid" | "cancelled"; createdAt: string; }
