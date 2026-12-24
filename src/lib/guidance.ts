import type { DiffField, Flag, MatchResult } from "./types";

type Topic = DiffField | Flag | "missingIn2B" | "missingInBooks";

/** What the reviewer sees, and what to do about it. Text only: it decides nothing. */
export const GUIDE: Record<Topic, { see: string; todo: string }> = {
  tax: {
    see: "Tax differs",
    todo: "Check the tax on the vendor's invoice. If you accept, only the lower amount counts as ready to claim.",
  },
  taxable: {
    see: "Taxable value differs",
    todo: "Check the taxable value on the vendor's invoice.",
  },
  taxHead: {
    see: "Tax head differs",
    todo: "Check the place of supply on the invoice. It decides whether IGST or CGST+SGST is right.",
  },
  date: {
    see: "Date differs",
    todo: "Check the date on the vendor's invoice.",
  },
  invoiceNo: {
    see: "Invoice number differs slightly",
    todo: "Open the invoice and check that both numbers belong to the same bill.",
  },
  BLOCKED_CREDIT: {
    see: "Possible blocked credit",
    todo: "Check what was bought and why. Accept only if this credit is allowed for the business.",
  },
  DUPLICATE_IN_BOOKS: {
    see: "Duplicate in books",
    todo: "Check whether one invoice was entered twice. If so, accept one entry and reject the other with a note.",
  },
  INVALID_GSTIN: {
    see: "Invalid vendor GSTIN",
    todo: "Compare the GSTIN with the one printed on the invoice.",
  },
  missingIn2B: {
    see: "Missing in 2B",
    todo: "Ask the vendor to report the invoice. Keep it pending until it appears in 2B.",
  },
  missingInBooks: {
    see: "Missing in books",
    todo: "Find the invoice. If it is yours, record it in books and accept it. If not, reject it.",
  },
};

export function guidanceFor(result: MatchResult): string[] {
  const topics: Topic[] = [...result.diffFields, ...result.flags];
  // An extra copy is usually an entry mistake, so chasing the vendor comes second.
  if (result.status === "MISSING IN 2B" && !result.flags.includes("DUPLICATE_IN_BOOKS")) {
    topics.unshift("missingIn2B");
  }
  if (result.status === "MISSING IN BOOKS") topics.unshift("missingInBooks");
  return topics.map((topic) => GUIDE[topic].todo);
}
