import { readFileSync } from "node:fs";
import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import { parseBooksCsv, parseTwoBCsv } from "./csv";
import { matchInvoices } from "./match";
import { buildReport } from "./report";
import {
  approveHighConfidence, changeMonth, cleaningNote, daysToDue, decide, dueDate, dueText,
  EMPTY_STATE, followsSuggestion, itcFor, itcTotals, pickRandom, shiftMonth, signOff,
  startReview, undecided, type Choice, type ReviewState,
} from "./review";
import { clearState, loadState, saveState, STORAGE_KEY } from "./storage";

const read = (name: string) => readFileSync(`public/samples/${name}`, "utf8");
const booksText = read("purchase-register.csv");
const twoBText = read("gstr-2b.csv");
const results = matchInvoices(parseBooksCsv(booksText).rows, parseTwoBCsv(twoBText).rows);
const AT = "2026-12-01T10:00:00.000Z";
const start = startReview(
  { ...EMPTY_STATE, reviewer: "Asha", month: "2026-11" },
  { books: { name: "b.csv", text: booksText }, twoB: { name: "g.csv", text: twoBText } },
  AT,
);
const find = (no: string, status?: string) =>
  results.find(
    (r) =>
      (r.book ?? r.twoB)!.raw["Invoice No"] === no && (!status || r.status === status),
  )!;
const trap = results.find((r) => r.twoB?.raw["Invoice No"] === "INV/2/4001")!;
const missingIn2B = find("NPH/583");
const missingInBooks = find("VL0131");

function finishAll(state: ReviewState): ReviewState {
  let next = approveHighConfidence(state, results, AT);
  for (const r of undecided(next, results)) next = decide(next, r, "Keep pending", "Later", AT);
  return next;
}

describe("decisions", () => {
  it.each<[string, typeof trap, Choice, boolean]>([
    ["check & accept: accept", trap, "Accept", true],
    ["check & accept: reject", trap, "Reject", false],
    ["blocked credit: accept", find("ANC-207"), "Accept", true],
    ["blocked credit: keep pending", find("ANC-207"), "Keep pending", false],
    ["missing in 2B: keep pending", missingIn2B, "Keep pending", true],
    ["missing in 2B: follow up", missingIn2B, "Follow up vendor", true],
    ["missing in 2B: accept", missingIn2B, "Accept", false],
    ["missing in books: accept", missingInBooks, "Accept", true],
    ["missing in books: reject", missingInBooks, "Reject", true],
    ["missing in books: follow up", missingInBooks, "Follow up vendor", false],
  ])("%s", (_name, result, choice, expected) => {
    expect(followsSuggestion(result, choice)).toBe(expected);
  });

  it("requires a note only when the choice differs from the suggestion", () => {
    expect(() => decide(start, trap, "Reject", "   ", AT)).toThrow("note is required");
    expect(decide(start, trap, "Accept", "", AT).decisions[trap.id].choice).toBe("Accept");
    const rejected = decide(start, trap, "Reject", " Wrong invoice ", AT);
    expect(rejected.log.at(-1)).toEqual({
      at: AT, reviewer: "Asha", vendor: "Deccan IT Solutions Pvt Ltd",
      invoiceNo: "INV/24/001", action: "Reject", note: "Wrong invoice",
    });
  });

  it("keeps every change of mind in the log", () => {
    const twice = decide(decide(start, trap, "Accept", "", AT), trap, "Reject", "No", AT);
    expect(twice.decisions[trap.id].choice).toBe("Reject");
    expect(twice.log.map((e) => e.action)).toEqual(["Compared files", "Accept", "Reject"]);
  });

  it("bulk approves only high-confidence rows and logs each one", () => {
    const next = approveHighConfidence(start, results, AT);
    expect(Object.keys(next.decisions)).toHaveLength(16);
    expect(next.log).toHaveLength(17);
    expect(next.decisions[trap.id]).toBeUndefined();
    expect(approveHighConfidence(next, results, AT).log).toHaveLength(17);
  });

  it("explains numbers matched after cleaning", () => {
    expect(cleaningNote(find("INV/24/001", "HIGH CONFIDENCE"))).toBe(
      "Matched after cleaning: INV/24/001 = INV24001",
    );
    expect(cleaningNote(find("SPM/1041"))).toBeNull();
    expect(cleaningNote(find("AC/2026/118"))).toBeNull();
  });
});

describe("sign-off", () => {
  it("is refused while any invoice is undecided", () => {
    expect(() => signOff(start, results, AT)).toThrow("27 invoices still need a decision");
  });
  it("is withdrawn by a later decision or month change", () => {
    const signed = signOff(finishAll(start), results, AT);
    expect(signed.signedOff).toEqual({ reviewer: "Asha", at: AT });
    expect(decide(signed, trap, "Accept", "", AT).signedOff).toBeNull();
    expect(changeMonth(signed, "2026-10", AT).signedOff).toBeNull();
    expect(changeMonth(signed, "2026-11", AT).signedOff).not.toBeNull();
  });
  it("starting a new review clears decisions, log and sign-off", () => {
    const again = startReview(signOff(finishAll(start), results, AT), start.files!, AT);
    expect(again).toEqual(start);
  });
});

describe("ITC totals", () => {
  const total = (s: ReviewState) => {
    const t = itcTotals(results, s);
    return Math.round((t.ready + t.atRisk + t.notClaimed) * 100) / 100;
  };
  it("counts high confidence as ready and the rest as at risk", () => {
    const highTax = results
      .filter((r) => r.status === "HIGH CONFIDENCE")
      .reduce((sum, r) => sum + r.book!.tax!, 0);
    const t = itcTotals(results, start);
    expect(t.ready).toBeCloseTo(highTax, 2);
    expect(t.notClaimed).toBe(0);
  });
  it("claims only the tax 2B shows when an invoice with different tax is accepted", () => {
    const d = decide(start, trap, "Accept", "", AT).decisions[trap.id];
    expect(itcFor(trap, d)).toEqual({ ready: 1800, atRisk: 0, notClaimed: 7200 });
  });
  it("never makes an invoice missing in 2B ready to claim", () => {
    const d = decide(start, missingIn2B, "Accept", "Have the paper bill", AT);
    expect(itcFor(missingIn2B, d.decisions[missingIn2B.id])).toEqual({
      ready: 0, atRisk: 3420, notClaimed: 0,
    });
  });
  it("always adds up to the same total", () => {
    const before = total(start);
    let s = start;
    results.forEach((r, i) => {
      s = decide(s, r, (["Accept", "Reject", "Keep pending"] as const)[i % 3], "n", AT);
      expect(total(s)).toBe(before);
    });
  });
});

describe("due date", () => {
  it("is the 20th of the next month, across a year end", () => {
    expect(dueDate("2026-11")).toBe("2026-12-20");
    expect(dueDate("2026-12")).toBe("2027-01-20");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
  it("counts days and says when it has passed", () => {
    expect(daysToDue("2026-11", "2026-12-01")).toBe(19);
    expect(dueText("2026-11", "2026-12-19")).toBe("1 day left");
    expect(dueText("2026-11", "2026-12-20")).toBe("Due today");
    expect(dueText("2026-11", "2026-12-25")).toBe("5 days overdue");
  });
});

it("picks different items at random, and all of them when there are few", () => {
  const picked = pickRandom([1, 2, 3, 4, 5, 6, 7, 8], 5);
  expect(new Set(picked).size).toBe(5);
  expect(pickRandom([1, 2], 5).sort()).toEqual([1, 2]);
});

describe("report", () => {
  it("contains the summary, every invoice and the audit log", () => {
    const csv = buildReport(signOff(finishAll(start), results, AT), results);
    const rows = Papa.parse<string[]>(csv).data;
    expect(rows[0]).toEqual(["ITC sign-off report", "November 2026"]);
    expect(rows[1]).toEqual(["Signed off by", "Asha"]);
    const header = rows.findIndex((r) => r[0] === "Vendor");
    const log = rows.findIndex((r) => r[0] === "Audit log");
    expect(log - header - 2).toBe(27);
    expect(rows.length - log - 2).toBe(1 + 27 + 1);
  });
  it("neutralises spreadsheet formulas in notes", () => {
    const csv = buildReport(decide(start, trap, "Reject", "=1+1", AT), results);
    expect(csv).toContain("'=1+1");
    expect(csv).not.toContain(",=1+1");
  });
});

describe("storage", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  };
  it("round-trips and clears", () => {
    const store = memory();
    const state = finishAll(start);
    expect(saveState(() => store, state)).toBe(true);
    expect(loadState(() => store)).toEqual(state);
    clearState(() => store);
    expect(loadState(() => store)).toEqual(EMPTY_STATE);
  });
  it.each(["{broken", "null", "[]", '{"version":2}', '{"version":1}'])(
    "starts fresh from %s",
    (text) => {
      const store = memory();
      store.setItem(STORAGE_KEY, text);
      expect(loadState(() => store)).toEqual(EMPTY_STATE);
    },
  );
  it("survives a browser that blocks storage", () => {
    const blocked = () => {
      throw new Error("denied");
    };
    expect(loadState(blocked)).toEqual(EMPTY_STATE);
    expect(saveState(blocked, start)).toBe(false);
    expect(clearState(blocked)).toBe(false);
  });
});
