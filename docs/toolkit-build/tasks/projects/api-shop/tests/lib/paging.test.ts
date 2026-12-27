import { expect, it } from "vitest";
import { pageOf } from "../../src/lib/paging.js";
it("defaults to the first 20", () => { expect(pageOf({})).toEqual({ limit: 20, offset: 0 }); });
it("caps the size", () => { expect(pageOf({ page: "2", pageSize: "500" })).toEqual({ limit: 100, offset: 100 }); });
