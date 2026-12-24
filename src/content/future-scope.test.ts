import { expect, it } from "vitest";
import { isValidGstin } from "../lib/gstin";
import { futureScope } from "./future-scope";

it("shows only GSTINs that pass the tool's own check", () => {
  const found = JSON.stringify(futureScope).match(/\b\d{2}[A-Z]{5}\d{4}[A-Z]\w{3}\b/g) ?? [];
  expect(found).toHaveLength(3);
  for (const gstin of found) expect(isValidGstin(gstin), gstin).toBe(true);
});
