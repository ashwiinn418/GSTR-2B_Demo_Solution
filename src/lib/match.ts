import { formatDate, formatINR, formatTaxHeads } from "./format";
import { isValidGstin } from "./gstin";
import type {
  BookInvoice,
  DiffField,
  Flag,
  Invoice,
  MatchResult,
  Status,
  SuggestedAction,
  TwoBInvoice,
} from "./types";

const TOLERANCE_PAISE = 100; // ±₹1
const MAX_EDIT_DISTANCE = 2;

// "car" is matched as a whole word so carton, cargo and card are not flagged.
const BLOCKED_WORDS =
  /\bcars?\b|motor vehicle|food|catering|restaurant|gift|mobile|phone|club/i;
const BLOCKED_CODES = ["8703", "8517", "9963"];

interface Pair {
  book: BookInvoice;
  twoB: TwoBInvoice;
}

/** Difference in whole paise, so 0.1 + 0.2 style errors cannot cross the limit. */
function paiseApart(a: number | null, b: number | null): number {
  return a === null || b === null ? Infinity : Math.abs(Math.round((a - b) * 100));
}

const withinTolerance = (a: number | null, b: number | null) =>
  paiseApart(a, b) <= TOLERANCE_PAISE;

const sameDate = (a: Invoice, b: Invoice) =>
  a.parsedDate !== null && a.parsedDate === b.parsedDate;

/** Levenshtein distance. */
export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[b.length];
}

/** Amount and date differences between a linked pair, with their reasons. */
function compare({ book, twoB }: Pair): { diffFields: DiffField[]; reasons: string[] } {
  const diffFields: DiffField[] = [];
  const reasons: string[] = [];

  const amounts = [
    ["tax", "Tax", book.tax, twoB.tax],
    ["taxable", "Taxable value", book.taxable, twoB.taxable],
  ] as const;
  for (const [field, label, inBooks, in2B] of amounts) {
    if (withinTolerance(inBooks, in2B)) continue;
    diffFields.push(field);
    if (inBooks === null || in2B === null) {
      const where = [inBooks === null && "books", in2B === null && "2B"].filter(Boolean);
      reasons.push(`${label} could not be read in ${where.join(" and ")}`);
    } else {
      const gap = formatINR(paiseApart(inBooks, in2B) / 100);
      reasons.push(
        `${label} differs by ${gap} (books ${formatINR(inBooks)}, 2B ${formatINR(in2B)})`,
      );
    }
  }

  // Same total under a different head, so the total alone would hide it.
  if (withinTolerance(book.tax, twoB.tax) && !withinTolerance(book.igst, twoB.igst)) {
    diffFields.push("taxHead");
    const in2B = formatTaxHeads(twoB.igst, twoB.cgstSgst);
    const inBooks = formatTaxHeads(book.igst, book.cgstSgst);
    reasons.push(
      `Tax head differs: ${in2B} in 2B vs ${inBooks} in books — check place of supply`,
    );
  }

  if (!sameDate(book, twoB)) {
    diffFields.push("date");
    const show = (inv: Invoice) =>
      inv.parsedDate
        ? formatDate(inv.parsedDate)
        : `unreadable "${inv.raw["Invoice Date"]}"`;
    reasons.push(`Date differs: books ${show(book)}, 2B ${show(twoB)}`);
  }
  return { diffFields, reasons };
}

function isBlockedCredit(book: BookInvoice): boolean {
  const code = book.raw.HSN.replace(/\D/g, "");
  return (
    BLOCKED_WORDS.test(book.raw.Description) ||
    BLOCKED_CODES.some((prefix) => code.startsWith(prefix))
  );
}

function suggest(status: Status, flags: Flag[]): SuggestedAction {
  switch (status) {
    case "HIGH CONFIDENCE":
      return "Approve";
    case "MISSING IN 2B":
      return "Keep pending + follow up vendor";
    case "MISSING IN BOOKS":
      return "Record or reject";
    case "NEEDS REVIEW":
      return flags.includes("BLOCKED_CREDIT") ? "Confirm business use" : "Check & accept";
  }
}

function groupBy<T>(items: Iterable<T>, key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
}

const exactKey = (inv: Invoice) => `${inv.gstin}|${inv.cleanNo}`;

export function matchInvoices(books: BookInvoice[], twoB: TwoBInvoice[]): MatchResult[] {
  const openBooks = new Set(books);
  const openTwoB = new Set(twoB);
  // Blank invoice numbers are never treated as equal to each other.
  const bookGroups = groupBy(
    books.filter((b) => b.cleanNo !== ""),
    exactKey,
  );

  /**
   * One pass over the still-unlinked rows. Candidates are linked best score first
   * (lower is better, compared left to right), so when several rows compete the
   * closest pair wins whatever the file order. Each row is used at most once.
   */
  function link(
    key: (inv: Invoice) => string,
    score: (pair: Pair) => number[] | null,
  ): Pair[] {
    const booksByKey = groupBy(
      [...openBooks].filter((b) => b.cleanNo !== ""),
      key,
    );
    const candidates: { pair: Pair; score: number[] }[] = [];
    for (const g of openTwoB) {
      if (g.cleanNo === "") continue;
      for (const b of booksByKey.get(key(g)) ?? []) {
        const pair = { book: b, twoB: g };
        const s = score(pair);
        if (s) candidates.push({ pair, score: s });
      }
    }
    candidates.sort((x, y) => {
      const i = x.score.findIndex((value, k) => value !== y.score[k]);
      return i === -1 ? 0 : x.score[i] < y.score[i] ? -1 : 1;
    });
    const linked: Pair[] = [];
    for (const { pair } of candidates) {
      if (!openBooks.has(pair.book) || !openTwoB.has(pair.twoB)) continue;
      openBooks.delete(pair.book);
      openTwoB.delete(pair.twoB);
      linked.push(pair);
    }
    return linked;
  }

  const results: MatchResult[] = [];

  function add(
    book: BookInvoice | null,
    g: TwoBInvoice | null,
    status: Status,
    reasons: string[],
    diffFields: DiffField[],
  ) {
    const flags: Flag[] = [];
    if (book && isBlockedCredit(book)) {
      flags.push("BLOCKED_CREDIT");
      reasons.push(
        `Possible blocked credit: "${book.raw.Description}" (HSN/SAC ${book.raw.HSN || "blank"})`,
      );
    }
    const gstin = (book ?? g)!.gstin;
    if (!isValidGstin(gstin)) {
      flags.push("INVALID_GSTIN");
      reasons.push(`Invalid vendor GSTIN: ${gstin || "blank"}`);
    }
    const copies = book ? (bookGroups.get(exactKey(book)) ?? []) : [];
    if (copies.length > 1) {
      flags.push("DUPLICATE_IN_BOOKS");
      reasons.push(
        `Duplicate in books: recorded ${copies.length} times (rows ${copies.map((c) => c.rowNo).join(", ")})`,
      );
    }
    const finalStatus =
      status === "HIGH CONFIDENCE" && flags.length > 0 ? "NEEDS REVIEW" : status;
    if (finalStatus === "HIGH CONFIDENCE") {
      reasons.push("Invoice number, date, taxable value and tax all match");
    }
    results.push({
      id: `books-${book?.rowNo ?? "none"}_2b-${g?.rowNo ?? "none"}`,
      status: finalStatus,
      book,
      twoB: g,
      reasons,
      flags,
      diffFields,
      suggestedAction: suggest(finalStatus, flags),
    });
  }

  // Pass 1: same GSTIN + same cleaned number.
  const exact = link(exactKey, (pair) => [
    compare(pair).diffFields.length,
    paiseApart(pair.book.tax, pair.twoB.tax),
    paiseApart(pair.book.taxable, pair.twoB.taxable),
    pair.book.raw["Invoice No"] === pair.twoB.raw["Invoice No"] ? 0 : 1,
  ]);
  for (const pair of exact) {
    const { diffFields, reasons } = compare(pair);
    const status = diffFields.length === 0 ? "HIGH CONFIDENCE" : "NEEDS REVIEW";
    add(pair.book, pair.twoB, status, reasons, diffFields);
  }

  // Pass 2, leftovers only: same GSTIN, tax and date, and a nearly equal number.
  const probable = link(
    (inv) => inv.gstin,
    ({ book, twoB: g }) => {
      if (!withinTolerance(book.tax, g.tax) || !sameDate(book, g)) return null;
      const distance = editDistance(book.cleanNo, g.cleanNo);
      return distance <= MAX_EDIT_DISTANCE
        ? [distance, paiseApart(book.taxable, g.taxable)]
        : null;
    },
  );
  for (const pair of probable) {
    const { diffFields, reasons } = compare(pair);
    const numbers = `${pair.book.raw["Invoice No"]} vs ${pair.twoB.raw["Invoice No"]}`;
    reasons.unshift(`Probably same invoice, number written differently (${numbers})`);
    add(pair.book, pair.twoB, "NEEDS REVIEW", reasons, ["invoiceNo", ...diffFields]);
  }

  // Leftovers.
  for (const book of openBooks) {
    // An extra copy of an invoice that 2B does contain: saying the supplier has not
    // reported it would be untrue and would send the accountant after the vendor.
    const twinMatched = bookGroups
      .get(exactKey(book))
      ?.some((copy) => copy !== book && !openBooks.has(copy));
    const reason = twinMatched
      ? "Extra copy: the 2B entry is already matched to another books row"
      : "Supplier hasn't reported this invoice";
    add(book, null, "MISSING IN 2B", [reason], []);
  }
  for (const g of openTwoB) {
    add(null, g, "MISSING IN BOOKS", ["In 2B but not recorded in books"], []);
  }

  // Books file order, then 2B-only rows in 2B file order.
  return results.sort(
    (a, b) =>
      (a.book?.rowNo ?? Infinity) - (b.book?.rowNo ?? Infinity) ||
      (a.twoB?.rowNo ?? 0) - (b.twoB?.rowNo ?? 0),
  );
}
