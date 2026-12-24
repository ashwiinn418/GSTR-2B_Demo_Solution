"use client";

import { useState } from "react";
import { formatDate, formatINR, formatTimestamp } from "@/lib/format";
import {
  approveHighConfidence,
  cleaningNote,
  pickRandom,
  type ReviewState,
} from "@/lib/review";
import type { MatchResult } from "@/lib/types";
import { StepHeading } from "./step-heading";
import { update } from "./use-review";

export function BulkApprove({
  state,
  results,
}: {
  state: ReviewState;
  results: MatchResult[];
}) {
  const [sample, setSample] = useState<MatchResult[] | null>(null);
  const high = results.filter((r) => r.status === "HIGH CONFIDENCE");
  const left = high.filter((r) => !state.decisions[r.id]);
  const approval = high.length > 0 ? state.decisions[high[0].id] : undefined;

  let body: React.ReactNode;
  if (high.length === 0) {
    body = <p className="mt-3 text-sm">There are no high-confidence matches to approve.</p>;
  } else if (left.length === 0) {
    body = (
      <p role="status" className="mt-3 text-sm">
        <span className="font-semibold">{high.length} approved</span> by {approval?.reviewer},{" "}
        {approval && formatTimestamp(approval.at)}.
      </p>
    );
  } else if (sample) {
    body = (
      <div className="mt-3">
        <p className="text-sm">
          Check these {sample.length} against the invoices. They were picked at random from{" "}
          {left.length}.
        </p>
        <MatchTable rows={sample} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              update((s) => approveHighConfidence(s, results, new Date().toISOString()));
              setSample(null);
            }}
          >
            Approve all {left.length}
          </button>
          <button type="button" className="btn" onClick={() => setSample(null)}>
            Cancel
          </button>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="mt-3">
        <p className="mb-3 max-w-prose text-sm">
          In these {left.length} invoices the number, date, taxable value and tax all match.
          You will check 5 at random first.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setSample(pickRandom(left, 5))}
        >
          Approve all high-confidence matches
        </button>
      </div>
    );
  }

  return (
    <section id="approve" aria-labelledby="bulk-heading" className="section scroll-mt-28">
      <StepHeading id="bulk-heading" done={high.length > 0 && left.length === 0}>
        3. Approve high-confidence matches
      </StepHeading>
      {body}
      {high.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer py-2">
            View all {high.length} high-confidence matches
          </summary>
          <MatchTable rows={high} />
        </details>
      )}
    </section>
  );
}

function MatchTable({ rows }: { rows: MatchResult[] }) {
  return (
    <div
      className="mt-2 overflow-x-auto"
      tabIndex={0}
      role="region"
      aria-label="Matched invoices"
    >
      <table className="grid-table min-w-2xl">
        <thead>
          <tr>
            <th scope="col">Vendor</th>
            <th scope="col">Invoice no</th>
            <th scope="col">Date</th>
            <th scope="col" className="num">
              Taxable value
            </th>
            <th scope="col" className="num">
              Tax in books
            </th>
            <th scope="col" className="num">
              Tax in 2B
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.book!.raw["Vendor Name"]}</td>
              <td>
                {r.book!.raw["Invoice No"]}
                {cleaningNote(r) && (
                  <span className="block text-muted">{cleaningNote(r)}</span>
                )}
              </td>
              {/* High confidence means these values were all readable. */}
              <td className="whitespace-nowrap">{formatDate(r.book!.parsedDate!)}</td>
              <td className="num">{formatINR(r.book!.taxable!)}</td>
              <td className="num">{formatINR(r.book!.tax!)}</td>
              <td className="num">{formatINR(r.twoB!.tax!)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
