import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import type { User } from "@/lib/types";
import { Markdown } from "./Markdown";
const members: User[] = [{ id: "u1", name: "Linh Tran", email: "l@x.io", role: "owner", color: "#000" }];
test("no script element, safe links, mention highlight", () => {
  const { container } = render(<Markdown members={members} source={'<script>alert(1)</script> [x](https://a.io) [y](javascript:alert(1)) @Linh **b**'} />);
  expect(container.querySelector("script")).toBeNull();
  const links = container.querySelectorAll("a");
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
  expect(links[0].getAttribute("target")).toBe("_blank");
  expect(container.querySelector("mark")?.textContent).toBe("@Linh");
  expect(container.querySelector("strong")?.textContent).toBe("b");
  expect(container.textContent).toContain("<script>alert(1)</script>");
});
test("empty source renders nothing harmful", () => {
  const { container } = render(<Markdown members={[]} source="" />);
  expect(container.textContent).toBe("");
});
