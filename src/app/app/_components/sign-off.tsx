"use client";

import { useState } from "react";
import { formatTimestamp } from "@/lib/format";
import { buildReport } from "@/lib/report";
import { formatMonth, signOff, undecided, type ReviewState } from "@/lib/review";
import type { MatchResult } from "@/lib/types";
import { StepHeading } from "./step-heading";
import { update } from "./use-review";

const FIRST_ENTRIES = 20;

function download(state: ReviewState, results: MatchResult[]) {
  const blob = new Blob([buildReport(state, results)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `itc-signoff-${state.month}.csv`;
  link.click();
  // Revoking straight away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function SignOff({ state, results }: { state: ReviewState; results: MatchResult[] }) {
  const [showAll, setShowAll] = useState(false);
  const left = undecided(state, results).length;
  const newestFirst = [...state.log].reverse();
  const entries = showAll ? newestFirst : newestFirst.slice(0, FIRST_ENTRIES);

  return (
    <section id="sign-off" aria-labelledby="signoff-heading" className="section scroll-mt-28">
      <StepHeading id="signoff-heading" done={state.signedOff !== null}>
        5. Audit log and sign-off
      </StepHeading>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        {state.signedOff ? (
          <>
            <p role="status">
              <span className="font-semibold">{formatMonth(state.month)} signed off</span> by{" "}
              {state.signedOff.reviewer}, {formatTimestamp(state.signedOff.at)}. Any later
              change needs a new sign-off.
            </p>
            <button type="button" className="btn" onClick={() => download(state, results)}>
              Download report again
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={left > 0}
              aria-describedby="signoff-help"
              onClick={() =>
                download(
                  update((s) => signOff(s, results, new Date().toISOString())),
                  results,
                )
              }
            >
              Sign off month
            </button>
            <p id="signoff-help">
              {left > 0
                ? `${left} ${left === 1 ? "invoice still needs" : "invoices still need"} a decision before you can sign off.`
                : "Every invoice has a decision. Signing off downloads the CSV report."}
            </p>
          </>
        )}
      </div>

      <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Audit log">
        <table className="grid-table min-w-3xl">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Reviewer</th>
              <th scope="col">Invoice</th>
              <th scope="col">Action</th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={newestFirst.length - i}>
                <td className="whitespace-nowrap">{formatTimestamp(e.at)}</td>
                <td>{e.reviewer}</td>
                <td>{e.vendor ? `${e.vendor}, ${e.invoiceNo}` : "Whole month"}</td>
                <td className="whitespace-nowrap">{e.action}</td>
                <td>{e.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {newestFirst.length > FIRST_ENTRIES && (
        <button type="button" className="btn mt-3" onClick={() => setShowAll(!showAll)}>
          {showAll ? `Show latest ${FIRST_ENTRIES}` : `Show all ${newestFirst.length} entries`}
        </button>
      )}
    </section>
  );
}
