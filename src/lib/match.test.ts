import { describe, expect, it } from "vitest";
import { toInvoice } from "./csv";
import { editDistance, matchInvoices } from "./match";
import type { RawBookRow } from "./types";

const base: RawBookRow = {
  "Vendor Name": "Test Vendor",
  "Vendor GSTIN": "27AAPFU0939F1ZV",
  "Invoice No": "INV/24/001",
  "Invoice Date": "05-11-2026",
  "Taxable Value": "10000",
  IGST: "1800",
  CGST: "0",
  SGST: "0",
  Description: "Paper",
  HSN: "4802",
};
type Row = Partial<RawBookRow>;
const run = (books: Row[], twoB: Row[]) =>
  matchInvoices(
    books.map((r, i) => toInvoice({ ...base, ...r }, i + 1)),
    twoB.map((r, i) => toInvoice({ ...base, ...r }, i + 1)),
  );

describe("pass 1", () => {
  it("allows exactly ₹1 of difference in tax and taxable, but not more", () => {
    expect(run([{}], [{ IGST: "1801", "Taxable Value": "9999" }])[0].status).toBe(
      "HIGH CONFIDENCE",
    );
    const over = run([{}], [{ IGST: "1801.01" }])[0];
    expect(over.status).toBe("NEEDS REVIEW");
    expect(over.reasons).toEqual(["Tax differs by ₹1.01 (books ₹1,800, 2B ₹1,801.01)"]);
  });

  it("reviews a taxable value difference even when tax agrees", () => {
    const [r] = run([{}], [{ "Taxable Value": "12000" }]);
    expect(r.status).toBe("NEEDS REVIEW");
    expect(r.diffFields).toEqual(["taxable"]);
  });

  it("names the tax heads the right way round when books has IGST", () => {
    const [r] = run([{}], [{ IGST: "0", CGST: "900", SGST: "900" }]);
    expect(r.status).toBe("NEEDS REVIEW");
    expect(r.reasons).toEqual([
      "Tax head differs: CGST+SGST ₹1,800 in 2B vs IGST ₹1,800 in books — check place of supply",
    ]);
  });

  it("reports only the amount when the total tax differs too", () => {
    const [r] = run([{}], [{ IGST: "0", CGST: "600", SGST: "600" }]);
    expect(r.diffFields).toEqual(["tax"]);
  });

  it("does not match across vendors", () => {
    const results = run([{}], [{ "Vendor GSTIN": "29AAGCB7383J1Z4" }]);
    expect(results.map((r) => r.status)).toEqual(["MISSING IN 2B", "MISSING IN BOOKS"]);
  });

  it("never gives high confidence when values are unreadable on both sides", () => {
    const bad = { "Invoice Date": "soon", IGST: "n/a" };
    const [r] = run([bad], [bad]);
    expect(r.status).toBe("NEEDS REVIEW");
    expect(r.reasons).toEqual([
      "Tax could not be read in books and 2B",
      'Date differs: books unreadable "soon", 2B unreadable "soon"',
    ]);
  });

  it("does not treat two blank invoice numbers as the same invoice", () => {
    const results = run([{ "Invoice No": "" }], [{ "Invoice No": "-" }]);
    expect(results.map((r) => r.status)).toEqual(["MISSING IN 2B", "MISSING IN BOOKS"]);
  });

  it("pairs colliding numbers by closest values, whatever the file order", () => {
    const small = { "Invoice No": "INV/2/4001" };
    const large = { "Taxable Value": "50000", IGST: "9000" };
    const results = run([large, small], [small, large]);
    expect(results.map((r) => [r.book?.rowNo, r.twoB?.rowNo])).toEqual([[1, 2], [2, 1]]);
    expect(results.every((r) => r.diffFields.length === 0)).toBe(true);
  });
});

describe("pass 2", () => {
  it("computes edit distance", () => {
    expect(editDistance("INV2024", "INV24")).toBe(2);
    expect(editDistance("", "AB")).toBe(2);
    expect(editDistance("SAME", "SAME")).toBe(0);
  });

  it("links up to 2 edits apart, and not 3", () => {
    expect(run([{ "Invoice No": "INV2024" }], [{ "Invoice No": "INV24" }])).toHaveLength(1);
    expect(run([{ "Invoice No": "INV2024" }], [{ "Invoice No": "IN24" }])).toHaveLength(2);
  });

  it("requires the same date and tax", () => {
    const books = [{ "Invoice No": "INV2024" }];
    const near = { "Invoice No": "INV24" };
    expect(run(books, [{ ...near, "Invoice Date": "06-11-2026" }])).toHaveLength(2);
    expect(run(books, [{ ...near, IGST: "1802" }])).toHaveLength(2);
  });

  it("cannot take a row that pass 1 already linked", () => {
    const results = run([{ "Invoice No": "A101" }, { "Invoice No": "A102" }], [
      { "Invoice No": "A102" },
    ]);
    expect(results.map((r) => r.status)).toEqual(["MISSING IN 2B", "HIGH CONFIDENCE"]);
  });
});

describe("flags", () => {
  it.each(["Car hire", "Motor Vehicle repair", "Diwali gifts", "Mobile phones", "Club fees"])(
    "flags %s as possible blocked credit",
    (Description) => {
      const [r] = run([{ Description }], [{}]);
      expect(r.status).toBe("NEEDS REVIEW");
      expect(r.flags).toEqual(["BLOCKED_CREDIT"]);
      expect(r.suggestedAction).toBe("Confirm business use");
    },
  );
  it.each(["8703", "851712", "996334"])("flags HSN/SAC %s", (HSN) => {
    expect(run([{ HSN }], [{}])[0].flags).toEqual(["BLOCKED_CREDIT"]);
  });
  it.each(["Corrugated cartons", "Cardboard", "Cargo freight"])(
    "does not mistake %s for a car",
    (Description) => {
      expect(run([{ Description }], [{}])[0].status).toBe("HIGH CONFIDENCE");
    },
  );

  it("moves an otherwise perfect match with an invalid GSTIN to review", () => {
    const bad = { "Vendor GSTIN": "27AAPFU0939F1ZW" };
    const [r] = run([bad], [bad]);
    expect(r.status).toBe("NEEDS REVIEW");
    expect(r.flags).toEqual(["INVALID_GSTIN"]);
    expect(r.reasons).toEqual(["Invalid vendor GSTIN: 27AAPFU0939F1ZW"]);
  });

  it("tells both rows of an unreported duplicate that the supplier has not reported it", () => {
    const results = run([{}, {}], []);
    for (const r of results) {
      expect(r.status).toBe("MISSING IN 2B");
      expect(r.reasons).toEqual([
        "Supplier hasn't reported this invoice",
        "Duplicate in books: recorded 2 times (rows 1, 2)",
      ]);
    }
  });
});
