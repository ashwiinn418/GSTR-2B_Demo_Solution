import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseBooksCsv, parseTwoBCsv } from "./csv";
import { isValidGstin } from "./gstin";
import { matchInvoices } from "./match";
import type { MatchResult } from "./types";

const read = (name: string) => readFileSync(`public/samples/${name}`, "utf8");
const books = parseBooksCsv(read("purchase-register.csv"));
const twoB = parseTwoBCsv(read("gstr-2b.csv"));
const before = JSON.stringify([books.rows, twoB.rows]);
const results = matchInvoices(books.rows, twoB.rows);

function find(vendor: string, invoiceNo: string): MatchResult[] {
  return results.filter((r) => {
    const raw = (r.book ?? r.twoB)!.raw;
    return raw["Vendor Name"].startsWith(vendor) && raw["Invoice No"] === invoiceNo;
  });
}
function one(vendor: string, invoiceNo: string): MatchResult {
  const found = find(vendor, invoiceNo);
  expect(found).toHaveLength(1);
  return found[0];
}

const CLEAN = [
  ["Sahyadri", "SPM/1041"], ["Sahyadri", "SPM/1058"],
  ["Konkan", "KP-2217"], ["Konkan", "KP-2260"],
  ["Deccan", "DIS/26-27/0312"], ["Deccan", "DIS/26-27/0340"],
  ["Vindhya", "VL0098"], ["Vindhya", "VL0117"],
  ["Godavari", "GST-778"], ["Godavari", "GST-791"],
  ["Nilgiri", "NPH/554"], ["Nilgiri", "NPH/570"],
  ["Aravalli", "AC-3301"], ["Sutlej", "SE/0451"], ["Mandovi", "MFS-88"],
];

describe("sample files", () => {
  it("parse without errors and use only valid GSTINs", () => {
    expect([...books.errors, ...twoB.errors]).toEqual([]);
    expect([books.rows.length, twoB.rows.length]).toEqual([26, 24]);
    for (const row of [...books.rows, ...twoB.rows]) {
      expect(isValidGstin(row.gstin), row.gstin).toBe(true);
    }
  });

  it.each(CLEAN)("clean match: %s %s", (vendor, no) => {
    expect(one(vendor, no)).toMatchObject({
      status: "HIGH CONFIDENCE",
      suggestedAction: "Approve",
      flags: [],
      diffFields: [],
    });
  });

  it("number written differently, punctuation only: high confidence", () => {
    const r = one("Sutlej", "INV/24/001");
    expect(r.twoB?.raw["Invoice No"]).toBe("INV24001");
    expect(r.status).toBe("HIGH CONFIDENCE");
  });

  it("number written differently, characters differ: probable match to review", () => {
    expect(one("Aravalli", "AC/2026/118")).toMatchObject({
      status: "NEEDS REVIEW",
      diffFields: ["invoiceNo"],
      reasons: [
        "Probably same invoice, number written differently (AC/2026/118 vs AC/26/118)",
      ],
      suggestedAction: "Check & accept",
    });
  });

  it("wrong tax amount", () => {
    expect(one("Sahyadri", "SPM/1063")).toMatchObject({
      status: "NEEDS REVIEW",
      diffFields: ["tax"],
      reasons: ["Tax differs by ₹1,200 (books ₹3,600, 2B ₹2,400)"],
      suggestedAction: "Check & accept",
    });
  });

  it("same total tax under a different head", () => {
    expect(one("Sutlej", "SE/0466")).toMatchObject({
      status: "NEEDS REVIEW",
      diffFields: ["taxHead"],
      reasons: [
        "Tax head differs: IGST ₹4,500 in 2B vs CGST+SGST ₹4,500 in books — check place of supply",
      ],
      suggestedAction: "Check & accept",
    });
  });

  it("wrong date", () => {
    expect(one("Godavari", "GST-802")).toMatchObject({
      status: "NEEDS REVIEW",
      diffFields: ["date"],
      reasons: ["Date differs: books 05-11-2026, 2B 15-11-2026"],
      suggestedAction: "Check & accept",
    });
  });

  it.each([["Nilgiri", "NPH/583"], ["Mandovi", "MFS-94"]])(
    "missing in 2B: %s %s",
    (vendor, no) => {
      expect(one(vendor, no)).toMatchObject({
        status: "MISSING IN 2B",
        twoB: null,
        reasons: ["Supplier hasn't reported this invoice"],
        suggestedAction: "Keep pending + follow up vendor",
      });
    },
  );

  it("missing in books", () => {
    expect(one("Vindhya", "VL0131")).toMatchObject({
      status: "MISSING IN BOOKS",
      book: null,
      reasons: ["In 2B but not recorded in books"],
      suggestedAction: "Record or reject",
    });
  });

  it("possible blocked credit", () => {
    expect(one("Annapurna", "ANC-207")).toMatchObject({
      status: "NEEDS REVIEW",
      flags: ["BLOCKED_CREDIT"],
      diffFields: [],
      suggestedAction: "Confirm business use",
    });
  });

  it("duplicate in books: one copy links to 2B, neither is high confidence", () => {
    const copies = find("Konkan", "KP-2281");
    expect(copies.map((r) => r.status)).toEqual(["NEEDS REVIEW", "MISSING IN 2B"]);
    for (const r of copies) expect(r.flags).toEqual(["DUPLICATE_IN_BOOKS"]);
    expect(copies[1].reasons[0]).toBe(
      "Extra copy: the 2B entry is already matched to another books row",
    );
  });

  it("trap: INV/24/001 and INV/2/4001 clean to the same number but need review", () => {
    const r = one("Deccan", "INV/24/001");
    expect(r.twoB?.raw["Invoice No"]).toBe("INV/2/4001");
    expect(r.book?.cleanNo).toBe(r.twoB?.cleanNo);
    expect(r.status).toBe("NEEDS REVIEW");
    expect(r.reasons).toContain("Tax differs by ₹7,200 (books ₹9,000, 2B ₹1,800)");
  });

  it("gives the expected totals and uses every row exactly once", () => {
    const counts: Record<string, number> = {};
    for (const r of results) counts[r.status] = (counts[r.status] ?? 0) + 1;
    expect(counts).toEqual({
      "HIGH CONFIDENCE": 16,
      "NEEDS REVIEW": 7,
      "MISSING IN 2B": 3,
      "MISSING IN BOOKS": 1,
    });
    const usedBooks = results.flatMap((r) => (r.book ? [r.book.rowNo] : []));
    const usedTwoB = results.flatMap((r) => (r.twoB ? [r.twoB.rowNo] : []));
    expect(new Set(usedBooks).size).toBe(26);
    expect(usedBooks).toHaveLength(26);
    expect(new Set(usedTwoB).size).toBe(24);
    expect(usedTwoB).toHaveLength(24);
    expect(new Set(results.map((r) => r.id)).size).toBe(results.length);
  });

  it("does not modify the parsed rows", () => {
    expect(JSON.stringify([books.rows, twoB.rows])).toBe(before);
  });
});

describe("CSV problems", () => {
  it("names missing columns", () => {
    const out = parseBooksCsv("Vendor Name,Invoice No\nA,1\n");
    expect(out.rows).toEqual([]);
    expect(out.errors[0]).toContain("Vendor GSTIN");
    expect(out.errors[0]).toContain("HSN");
  });
  it("handles a BOM, Windows line endings and blank lines, keeping raw text", () => {
    const text = "\uFEFF" + read("gstr-2b.csv").replace(/\n/g, "\r\n") + "\r\n,,,,,,,\r\n";
    const out = parseTwoBCsv(text);
    expect(out.errors).toEqual([]);
    expect(out.rows).toHaveLength(24);
    expect(out.rows[2].raw["Invoice Date"]).toBe("03/11/2026");
  });
});
