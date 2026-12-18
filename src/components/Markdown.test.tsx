import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

describe("Markdown", () => {
  it("renders formatting and mentions without injecting HTML", () => {
    const { container } = render(<Markdown body={"**bold** <img src=x onerror=alert(1)> @Linh [bad](javascript:alert(1)) [ok](https://example.com)"} memberNames={["Linh Tran"]} />);
    expect(container.querySelector("strong")?.textContent).toBe("bold");
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(screen.getByText("@Linh")).toBeInTheDocument();
    const links = [...container.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://example.com"]);
  });
});
