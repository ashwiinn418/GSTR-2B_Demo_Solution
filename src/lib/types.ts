/** Raw CSV rows are kept exactly as uploaded: every value is the original string. */
export interface RawTwoBRow {
  "Vendor Name": string;
  "Vendor GSTIN": string;
  "Invoice No": string;
  "Invoice Date": string;
  "Taxable Value": string;
  IGST: string;
  CGST: string;
  SGST: string;
}

export interface RawBookRow extends RawTwoBRow {
  Description: string;
  HSN: string;
}

/** A raw row plus derived fields. `raw` is never modified. */
export interface Invoice<R extends RawTwoBRow = RawTwoBRow> {
  raw: Readonly<R>;
  /** Position in the file, counting the first data row as 1. */
  rowNo: number;
  gstin: string;
  cleanNo: string;
  /** ISO yyyy-mm-dd, or null when the date could not be read. */
  parsedDate: string | null;
  /** Rupees, or null when the amount could not be read. */
  taxable: number | null;
  /** IGST + CGST + SGST in rupees, or null when any of them could not be read. */
  tax: number | null;
  /** The two halves of `tax`: inter-state, and intra-state (CGST + SGST). */
  igst: number | null;
  cgstSgst: number | null;
}

export type BookInvoice = Invoice<RawBookRow>;
export type TwoBInvoice = Invoice<RawTwoBRow>;

export type Status =
  | "HIGH CONFIDENCE"
  | "NEEDS REVIEW"
  | "MISSING IN 2B"
  | "MISSING IN BOOKS";

export type Flag = "BLOCKED_CREDIT" | "INVALID_GSTIN" | "DUPLICATE_IN_BOOKS";

export type SuggestedAction =
  | "Approve"
  | "Keep pending + follow up vendor"
  | "Check & accept"
  | "Record or reject"
  | "Confirm business use";

export type DiffField = "invoiceNo" | "date" | "taxable" | "tax" | "taxHead";

export interface MatchResult {
  /** Same files in, same ids out, so saved decisions can be re-attached. */
  id: string;
  status: Status;
  book: BookInvoice | null;
  twoB: TwoBInvoice | null;
  reasons: string[];
  flags: Flag[];
  /** Fields that differ between books and 2B, for highlighting. */
  diffFields: DiffField[];
  suggestedAction: SuggestedAction;
}
