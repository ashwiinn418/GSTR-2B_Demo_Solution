import Papa from "papaparse";
import { cleanGstin, cleanInvoiceNo, parseAmount, parseDate, sumTax } from "./clean";
import type { BookInvoice, Invoice, RawBookRow, RawTwoBRow, TwoBInvoice } from "./types";

const TWO_B_COLUMNS = [
  "Vendor Name",
  "Vendor GSTIN",
  "Invoice No",
  "Invoice Date",
  "Taxable Value",
  "IGST",
  "CGST",
  "SGST",
] as const;
const BOOK_COLUMNS = [...TWO_B_COLUMNS, "Description", "HSN"] as const;

export interface ParseOutcome<T> {
  rows: T[];
  /** Problems to show the user. Missing columns also leave `rows` empty. */
  errors: string[];
}

export function toInvoice<R extends RawTwoBRow>(raw: R, rowNo: number): Invoice<R> {
  return {
    raw,
    rowNo,
    gstin: cleanGstin(raw["Vendor GSTIN"]),
    cleanNo: cleanInvoiceNo(raw["Invoice No"]),
    parsedDate: parseDate(raw["Invoice Date"]),
    taxable: parseAmount(raw["Taxable Value"]),
    tax: sumTax(raw.IGST, raw.CGST, raw.SGST),
    igst: sumTax(raw.IGST),
    cgstSgst: sumTax(raw.CGST, raw.SGST),
  };
}

function parseCsv<R extends RawTwoBRow>(
  text: string,
  columns: readonly string[],
): ParseOutcome<Invoice<R>> {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });
  const found = parsed.meta.fields ?? [];
  const missing = columns.filter((column) => !found.includes(column));
  if (missing.length > 0) {
    return { rows: [], errors: [`Missing columns: ${missing.join(", ")}`] };
  }
  const errors = parsed.errors.map((e) =>
    e.row === undefined ? e.message : `Row ${e.row + 1}: ${e.message}`,
  );
  const rows = parsed.data.map((record, i) => {
    // Short rows leave trailing columns undefined; treat those as blank.
    const raw = Object.fromEntries(columns.map((c) => [c, record[c] ?? ""]));
    return toInvoice(raw as unknown as R, i + 1);
  });
  return { rows, errors };
}

export const parseBooksCsv = (text: string): ParseOutcome<BookInvoice> =>
  parseCsv<RawBookRow>(text, BOOK_COLUMNS);

export const parseTwoBCsv = (text: string): ParseOutcome<TwoBInvoice> =>
  parseCsv<RawTwoBRow>(text, TWO_B_COLUMNS);
