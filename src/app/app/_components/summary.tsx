"use client";

import { wholeRupees } from "@/lib/format";
import {
  daysToDue,
  dueDateText,
  dueText,
  formatMonth,
  itcTotals,
  undecided,
  type ReviewState,
} from "@/lib/review";
import type { MatchResult, Status } from "@/lib/types";
import { AnimatedNumber } from "./animated-number";
import { STATUS_COLOR, STATUS_LABEL } from "./status";

const STATUSES: Status[] = [
  "HIGH CONFIDENCE",
  "NEEDS REVIEW",
  "MISSING IN 2B",
  "MISSING IN BOOKS",
];

export function Summary({
  state,
  results,
  today,
}: {
  state: ReviewState;
  results: MatchResult[];
  today: string;
}) {
  const itc = itcTotals(results, state);
  const left = undecided(state, results);
  const overdue = daysToDue(state.month, today) < 0;

  return (
    <section aria-labelledby="summary-heading" className="section">
      <h2 id="summary-heading" className="text-xl font-semibold tracking-tight">
        2. Summary for {formatMonth(state.month)}
      </h2>

      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl bg-ok-bg p-4">
          <dt className="text-sm">ITC ready to claim</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            <AnimatedNumber value={itc.ready} format={wholeRupees} />
          </dd>
        </div>
        <div className="rounded-xl bg-review-bg p-4">
          <dt className="text-sm">ITC at risk</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            <AnimatedNumber value={itc.atRisk} format={wholeRupees} />
          </dd>
        </div>
        <div className={`rounded-xl p-4 ${overdue ? "bg-missing-bg" : "bg-tint"}`}>
          <dt className="text-sm">GSTR-3B due {dueDateText(state.month)}</dt>
          <dd
            className={`text-2xl font-semibold tabular-nums ${overdue ? "text-missing" : ""}`}
          >
            {dueText(state.month, today)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 max-w-prose text-sm text-muted">
        Ready: high-confidence and accepted invoices, up to the tax shown in 2B. At risk:
        everything else until it is accepted or rejected. Not claimed:{" "}
        <span className="tabular-nums">
          <AnimatedNumber value={itc.notClaimed} format={wholeRupees} />
        </span>{" "}
        (rejected, or tax above the 2B amount).
      </p>

      <table className="grid-table mt-6 [&_td]:align-middle max-w-xl">
        <thead>
          <tr>
            <th scope="col">Result</th>
            <th scope="col" className="num">
              Invoices
            </th>
            <th scope="col" className="num">
              Left to decide
            </th>
          </tr>
        </thead>
        <tbody>
          {STATUSES.map((status) => (
            <tr key={status}>
              <th scope="row">
                <span className={`pill ${STATUS_COLOR[status]}`}>{STATUS_LABEL[status]}</span>
              </th>
              <td className="num">{results.filter((r) => r.status === status).length}</td>
              <td className="num">
                <AnimatedNumber value={left.filter((r) => r.status === status).length} />
              </td>
            </tr>
          ))}
          <tr className="font-semibold">
            <th scope="row">Total</th>
            <td className="num">{results.length}</td>
            <td className="num">
              <AnimatedNumber value={left.length} />
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
