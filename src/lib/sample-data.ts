import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseBooksCsv, parseTwoBCsv } from "./csv";
import { matchInvoices } from "./match";

/** Runs the real matching on the sample files. Server only: read once, at build time. */
export function matchSampleData() {
  const read = (name: string) =>
    readFileSync(join(process.cwd(), "public", "samples", name), "utf8");
  const books = parseBooksCsv(read("purchase-register.csv")).rows;
  const twoB = parseTwoBCsv(read("gstr-2b.csv")).rows;
  return { books, twoB, results: matchInvoices(books, twoB) };
}
