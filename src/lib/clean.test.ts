import { describe, expect, it } from "vitest";
import { cleanInvoiceNo, parseAmount, parseDate, sumTax } from "./clean";
import { formatDate, formatINR } from "./format";
import { isValidGstin } from "./gstin";

describe("parseDate", () => {
  it("reads 05-11-2026 as 5 November, not May 11", () => {
    expect(parseDate("05-11-2026")).toBe("2026-11-05");
  });
  it.each([
    ["05/11/2026", "2026-11-05"],
    ["2026-11-05", "2026-11-05"],
    [" 5-1-2026 ", "2026-01-05"],
    ["29-02-2028", "2028-02-29"],
  ])("reads %s as %s", (input, expected) => {
    expect(parseDate(input)).toBe(expected);
  });
  it.each(["31-02-2026", "29-02-2026", "11-25-2026", "05-11/2026", "05-11-26", "", "abc"])(
    "rejects %j",
    (input) => expect(parseDate(input)).toBeNull(),
  );
});

describe("cleanInvoiceNo", () => {
  it.each([
    ["INV/24/001", "INV24001"],
    ["inv - 24.0_01", "INV24001"],
    ["000451", "451"],
    ["0-0/451", "451"],
    ["VL0098", "VL0098"],
    ["000", "0"],
    ["", ""],
  ])("%j becomes %j", (input, expected) => {
    expect(cleanInvoiceNo(input)).toBe(expected);
  });
});

describe("amounts", () => {
  it.each([
    ["₹1,00,000", 100000],
    [" 8,685.05 ", 8685.05],
    ["-500", -500],
    ["", null],
    ["12abc", null],
  ])("parseAmount(%j) is %j", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });
  it("sums tax heads, treating blanks as zero and junk as unreadable", () => {
    expect(sumTax("", "0.1", "0.2")).toBe(0.3);
    expect(sumTax("₹1,800", "", "")).toBe(1800);
    expect(sumTax("x", "1", "1")).toBeNull();
  });
  it("formats in Indian style", () => {
    expect(formatINR(100000)).toBe("₹1,00,000");
    expect(formatINR(1234.5)).toBe("₹1,234.50");
    expect(formatDate("2026-11-05")).toBe("05-11-2026");
  });
});

describe("isValidGstin", () => {
  // Published examples, so the checksum is checked against data we did not generate.
  it.each(["27AAPFU0939F1ZV", "29AAGCB7383J1Z4"])("accepts %s", (gstin) => {
    expect(isValidGstin(gstin)).toBe(true);
  });
  it.each([
    ["wrong check character", "27AAPFU0939F1ZW"],
    ["one digit changed", "27AAPFU0938F1ZV"],
    ["two letters swapped", "27APAFU0939F1ZV"],
    ["too short", "27AAPFU0939F1Z"],
    ["14th character not Z", "27AAPFU0939F1AV"],
    ["blank", ""],
  ])("rejects %s", (_why, gstin) => {
    expect(isValidGstin(gstin)).toBe(false);
  });
});
