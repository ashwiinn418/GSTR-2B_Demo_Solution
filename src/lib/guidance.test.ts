import { describe, expect, it } from "vitest";
import { GUIDE, guidanceFor } from "./guidance";
import {
  approveHighConfidence, decide, EMPTY_STATE, nextStep, rowAnchor, signOff, undecided,
} from "./review";
import { matchSampleData } from "./sample-data";

const { results } = matchSampleData();
const AT = "2026-12-01T10:00:00.000Z";
const find = (no: string, status?: string) =>
  results.filter(
    (r) => (r.book ?? r.twoB)!.raw["Invoice No"] === no && (!status || r.status === status),
  )[0];

describe("guidanceFor", () => {
  it("tells the reviewer what to do for every doubtful sample invoice", () => {
    for (const r of results.filter((x) => x.status !== "HIGH CONFIDENCE")) {
      expect(guidanceFor(r).length, r.id).toBeGreaterThan(0);
    }
  });
  it("matches the problem", () => {
    expect(guidanceFor(find("SE/0466"))).toEqual([GUIDE.taxHead.todo]);
    expect(guidanceFor(find("VL0131"))).toEqual([GUIDE.missingInBooks.todo]);
    expect(guidanceFor(find("NPH/583"))).toEqual([GUIDE.missingIn2B.todo]);
  });
  it("does not send the reviewer to the vendor over an extra copy", () => {
    expect(guidanceFor(find("KP-2281", "MISSING IN 2B"))).toEqual([
      GUIDE.DUPLICATE_IN_BOOKS.todo,
    ]);
  });
});

it("nextStep walks from approval to decisions to sign-off", () => {
  let s = { ...EMPTY_STATE, reviewer: "Asha", month: "2026-11" };
  expect(nextStep(s, results)).toEqual({
    text: "Approve 16 high-confidence matches", target: "approve",
  });
  s = approveHighConfidence(s, results, AT);
  const [first, ...rest] = undecided(s, results);
  expect(nextStep(s, results)).toEqual({
    text: "Decide 11 doubtful invoices", target: rowAnchor(first),
  });
  for (const r of rest) s = decide(s, r, "Reject", "n", AT);
  expect(nextStep(s, results).text).toBe("Decide 1 doubtful invoice");
  s = decide(s, first, "Reject", "n", AT);
  expect(nextStep(s, results)).toEqual({ text: "Sign off November 2026", target: "sign-off" });
  s = signOff(s, results, AT);
  expect(nextStep(s, results).target).toBeNull();
});
