import Papa from "papaparse";
import { formatDate, formatTimestamp } from "./format";
import { describe, dueDateText, formatMonth, itcFor, itcTotals, type ReviewState } from "./review";
import type { Invoice, MatchResult } from "./types";

const INVOICE_COLUMNS = [
  "Vendor", "GSTIN", "Result",
  "Books invoice no", "2B invoice no", "Books date", "2B date",
  "Books taxable value", "2B taxable value", "Books tax", "2B tax",
  "Reasons", "Suggested action", "Decision", "Note", "Reviewer", "Decided at",
  "ITC ready to claim",
];

const date = (inv: Invoice | null) =>
  !inv ? "" : inv.parsedDate ? formatDate(inv.parsedDate) : inv.raw["Invoice Date"];

/** The sign-off report: month summary, then every invoice, then the audit log. */
export function buildReport(state: ReviewState, results: MatchResult[]): string {
  const itc = itcTotals(results, state);
  const rows: (string | number)[][] = [
    ["ITC sign-off report", formatMonth(state.month)],
    ["Signed off by", state.signedOff?.reviewer ?? "Not signed off"],
    ["Signed off at", state.signedOff ? formatTimestamp(state.signedOff.at) : ""],
    ["Purchase register", state.files?.books.name ?? ""],
    ["GSTR-2B", state.files?.twoB.name ?? ""],
    ["GSTR-3B due date", dueDateText(state.month)],
    ["ITC ready to claim", itc.ready],
    ["ITC at risk", itc.atRisk],
    ["ITC not claimed", itc.notClaimed],
    [""],
    INVOICE_COLUMNS,
    ...results.map((r) => {
      const d = state.decisions[r.id];
      return [
        describe(r).vendor,
        (r.book ?? r.twoB)!.gstin,
        r.status,
        r.book?.raw["Invoice No"] ?? "",
        r.twoB?.raw["Invoice No"] ?? "",
        date(r.book),
        date(r.twoB),
        r.book ? (r.book.taxable ?? r.book.raw["Taxable Value"]) : "",
        r.twoB ? (r.twoB.taxable ?? r.twoB.raw["Taxable Value"]) : "",
        r.book ? (r.book.tax ?? "unreadable") : "",
        r.twoB ? (r.twoB.tax ?? "unreadable") : "",
        r.reasons.join("; "),
        r.suggestedAction,
        d?.choice ?? "Undecided",
        d?.note ?? "",
        d?.reviewer ?? "",
        d ? formatTimestamp(d.at) : "",
        itcFor(r, d).ready,
      ];
    }),
    [""],
    ["Audit log"],
    ["Time", "Reviewer", "Vendor", "Invoice no", "Action", "Note"],
    ...state.log.map((e) => [
      formatTimestamp(e.at), e.reviewer, e.vendor, e.invoiceNo, e.action, e.note,
    ]),
  ];
  // Uploaded text could start with "=", which Excel would run as a formula.
  // The BOM makes Excel read the file as UTF-8.
  return "\uFEFF" + Papa.unparse(rows, { escapeFormulae: true });
}
