import { formatDate } from "./format";
import type { MatchResult, SuggestedAction } from "./types";

export const CHOICES = ["Accept", "Reject", "Keep pending", "Follow up vendor"] as const;
export type Choice = (typeof CHOICES)[number];

export interface Decision {
  choice: Choice;
  note: string;
  reviewer: string;
  /** ISO timestamp. */
  at: string;
}

export interface LogEntry {
  at: string;
  reviewer: string;
  /** Blank for actions on the whole month, such as sign-off. */
  vendor: string;
  invoiceNo: string;
  action: string;
  note: string;
}

export interface UploadedFile {
  name: string;
  text: string;
}

export interface ReviewState {
  version: 1;
  reviewer: string;
  /** yyyy-mm, or blank until chosen. */
  month: string;
  files: { books: UploadedFile; twoB: UploadedFile } | null;
  /** Keyed by MatchResult.id, so only valid for the current files. */
  decisions: Record<string, Decision>;
  /** Oldest first. */
  log: LogEntry[];
  signedOff: { reviewer: string; at: string } | null;
}

export const EMPTY_STATE: ReviewState = {
  version: 1,
  reviewer: "",
  month: "",
  files: null,
  decisions: {},
  log: [],
  signedOff: null,
};

/** The buttons that count as following each suggestion. Anything else needs a note. */
const FOLLOWS: Record<SuggestedAction, readonly Choice[]> = {
  Approve: ["Accept"],
  "Check & accept": ["Accept"],
  "Confirm business use": ["Accept"],
  "Keep pending + follow up vendor": ["Keep pending", "Follow up vendor"],
  "Record or reject": ["Accept", "Reject"],
};

export const followsSuggestion = (result: MatchResult, choice: Choice): boolean =>
  FOLLOWS[result.suggestedAction].includes(choice);

/** Vendor and invoice number as uploaded, preferring the books row. */
export function describe(result: MatchResult): { vendor: string; invoiceNo: string } {
  const raw = (result.book ?? result.twoB)!.raw;
  return { vendor: raw["Vendor Name"], invoiceNo: raw["Invoice No"] };
}

/** Set when the numbers were typed differently but are equal once cleaned. */
export function cleaningNote({ book, twoB }: MatchResult): string | null {
  if (!book || !twoB || book.cleanNo !== twoB.cleanNo) return null;
  const inBooks = book.raw["Invoice No"].trim();
  const in2B = twoB.raw["Invoice No"].trim();
  return inBooks === in2B ? null : `Matched after cleaning: ${inBooks} = ${in2B}`;
}

export function startReview(
  state: ReviewState,
  files: NonNullable<ReviewState["files"]>,
  at: string,
): ReviewState {
  return {
    ...state,
    files,
    decisions: {},
    signedOff: null,
    log: [
      {
        at,
        reviewer: state.reviewer,
        vendor: "",
        invoiceNo: "",
        action: "Compared files",
        note: `${files.books.name} with ${files.twoB.name} for ${formatMonth(state.month)}`,
      },
    ],
  };
}

function record(
  state: ReviewState,
  entries: { result: MatchResult; choice: Choice; action: string; note: string }[],
  at: string,
): ReviewState {
  const decisions = { ...state.decisions };
  const log = [...state.log];
  for (const { result, choice, action, note } of entries) {
    decisions[result.id] = { choice, note, reviewer: state.reviewer, at };
    log.push({ at, reviewer: state.reviewer, ...describe(result), action, note });
  }
  // A change after sign-off means the exported report is out of date.
  return { ...state, decisions, log, signedOff: null };
}

export function decide(
  state: ReviewState,
  result: MatchResult,
  choice: Choice,
  rawNote: string,
  at: string,
): ReviewState {
  const note = rawNote.trim();
  if (!note && !followsSuggestion(result, choice)) {
    throw new Error("A note is required when the choice differs from the suggestion");
  }
  return record(state, [{ result, choice, action: choice, note }], at);
}

/** Approves every high-confidence match that has no decision yet. */
export function approveHighConfidence(
  state: ReviewState,
  results: MatchResult[],
  at: string,
): ReviewState {
  const entries = results
    .filter((r) => r.status === "HIGH CONFIDENCE" && !state.decisions[r.id])
    .map((result) => ({
      result,
      choice: "Accept" as const,
      action: "Accept (bulk)",
      note: cleaningNote(result) ?? "",
    }));
  return record(state, entries, at);
}

export function changeMonth(state: ReviewState, month: string, at: string): ReviewState {
  if (!state.files || month === state.month) return { ...state, month };
  return {
    ...state,
    month,
    signedOff: null,
    log: [
      ...state.log,
      {
        at,
        reviewer: state.reviewer,
        vendor: "",
        invoiceNo: "",
        action: "Changed month",
        note: `${formatMonth(state.month)} to ${formatMonth(month)}`,
      },
    ],
  };
}

export const undecided = (state: ReviewState, results: MatchResult[]): MatchResult[] =>
  results.filter((r) => !state.decisions[r.id]);

export function signOff(state: ReviewState, results: MatchResult[], at: string): ReviewState {
  const left = undecided(state, results).length;
  if (left > 0) throw new Error(`${left} invoices still need a decision`);
  return {
    ...state,
    signedOff: { reviewer: state.reviewer, at },
    log: [
      ...state.log,
      {
        at,
        reviewer: state.reviewer,
        vendor: "",
        invoiceNo: "",
        action: "Signed off month",
        note: formatMonth(state.month),
      },
    ],
  };
}

export interface ItcSplit {
  ready: number;
  atRisk: number;
  notClaimed: number;
}

/**
 * Where one invoice's tax stands. The total is the books tax (2B tax if it is not in
 * books), and only tax that 2B also shows can be ready to claim.
 */
export function itcFor(result: MatchResult, decision: Decision | undefined): ItcSplit {
  const total = (result.book ?? result.twoB)!.tax ?? 0;
  if (decision?.choice === "Reject") return { ready: 0, atRisk: 0, notClaimed: total };
  const accepted =
    decision?.choice === "Accept" || (!decision && result.status === "HIGH CONFIDENCE");
  // Not in 2B: accepting it cannot make it claimable this month.
  if (!accepted || !result.twoB) return { ready: 0, atRisk: total, notClaimed: 0 };
  const ready = Math.min(total, result.twoB.tax ?? 0);
  return { ready, atRisk: 0, notClaimed: total - ready };
}

export function itcTotals(results: MatchResult[], state: ReviewState): ItcSplit {
  const sum = { ready: 0, atRisk: 0, notClaimed: 0 };
  for (const r of results) {
    const split = itcFor(r, state.decisions[r.id]);
    sum.ready += split.ready;
    sum.atRisk += split.atRisk;
    sum.notClaimed += split.notClaimed;
  }
  const paise = (n: number) => Math.round(n * 100) / 100;
  return {
    ready: paise(sum.ready),
    atRisk: paise(sum.atRisk),
    notClaimed: paise(sum.notClaimed),
  };
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2026-11" to "November 2026". */
export function formatMonth(month: string): string {
  const [year, m] = month.split("-");
  return `${MONTHS[Number(m) - 1]} ${year}`;
}

/** Month `offset` away from the given one: ("2026-01", -1) is "2025-12". */
export function shiftMonth(month: string, offset: number): string {
  const [year, m] = month.split("-").map(Number);
  const index = year * 12 + (m - 1) + offset;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** GSTR-3B is due on the 20th of the next month for monthly filers. */
export const dueDate = (month: string): string => `${shiftMonth(month, 1)}-20`;

/** Whole days from today (yyyy-mm-dd) to the due date. Negative when it has passed. */
export function daysToDue(month: string, today: string): number {
  return Math.round((Date.parse(dueDate(month)) - Date.parse(today)) / 86_400_000);
}

export function dueText(month: string, today: string): string {
  const days = daysToDue(month, today);
  const n = Math.abs(days);
  const unit = n === 1 ? "day" : "days";
  if (days === 0) return "Due today";
  return days > 0 ? `${n} ${unit} left` : `${n} ${unit} overdue`;
}

export const dueDateText = (month: string): string => formatDate(dueDate(month));

/** Up to `count` different items, chosen at random. */
export function pickRandom<T>(items: T[], count: number, random = Math.random): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return picked;
}

export interface NextStep {
  text: string;
  /** Element to jump to, or null when nothing is left to do. */
  target: string | null;
}

export const rowAnchor = (result: MatchResult): string => `row-${result.id}`;

/** The one thing the reviewer should do now. */
export function nextStep(state: ReviewState, results: MatchResult[]): NextStep {
  const left = undecided(state, results);
  const high = left.filter((r) => r.status === "HIGH CONFIDENCE").length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (high > 0) {
    return {
      text: `Approve ${plural(high, "high-confidence match", "high-confidence matches")}`,
      target: "approve",
    };
  }
  if (left.length > 0) {
    return {
      text: `Decide ${plural(left.length, "doubtful invoice", "doubtful invoices")}`,
      target: rowAnchor(left[0]),
    };
  }
  if (!state.signedOff) {
    return { text: `Sign off ${formatMonth(state.month)}`, target: "sign-off" };
  }
  return { text: `${formatMonth(state.month)} is signed off`, target: null };
}
