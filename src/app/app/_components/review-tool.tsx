"use client";

import { useMemo, useState } from "react";
import { parseBooksCsv, parseTwoBCsv } from "@/lib/csv";
import { matchInvoices } from "@/lib/match";
import type { ReviewState } from "@/lib/review";
import { SiteHeader } from "../../_components/site-header";
import { BulkApprove } from "./bulk-approve";
import { ConfirmButton } from "./confirm-button";
import { NextStepBar } from "./next-step-bar";
import { ReviewQueue } from "./review-queue";
import { SignOff } from "./sign-off";
import { Summary } from "./summary";
import { Upload } from "./upload";
import { resetReview, useReview } from "./use-review";

/** Today in the reviewer's own time zone, as yyyy-mm-dd. */
function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function ReviewTool() {
  const snapshot = useReview();
  const [resets, setResets] = useState(0);

  return (
    <div className="dots min-h-dvh">
      <SiteHeader current="tool" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Review GSTR-2B</h1>
          {snapshot && (
            <ConfirmButton
              label="Reset demo"
              question="Clear the files, decisions, audit log and your name?"
              confirmLabel="Clear everything"
              onConfirm={() => {
                resetReview();
                setResets(resets + 1);
              }}
            />
          )}
        </div>
        {snapshot ? (
          <>
            {!snapshot.saved && (
              <p role="alert" className="mt-4 text-sm text-missing">
                This browser could not save your work, so it will be lost if you refresh or
                close the page. Finish and export the report first.
              </p>
            )}
            <Steps key={resets} state={snapshot.state} today={localToday()} />
          </>
        ) : (
          <p className="mt-8 text-sm">Loading saved work…</p>
        )}
      </main>
    </div>
  );
}

function Steps({ state, today }: { state: ReviewState; today: string }) {
  const { files } = state;
  const booksText = files?.books.text;
  const twoBText = files?.twoB.text;
  const compared = useMemo(() => {
    if (booksText === undefined || twoBText === undefined) return null;
    const books = parseBooksCsv(booksText);
    const twoB = parseTwoBCsv(twoBText);
    return {
      results: matchInvoices(books.rows, twoB.rows),
      warnings: [
        ...books.errors.map((e) => `Purchase register: ${e}`),
        ...twoB.errors.map((e) => `GSTR-2B: ${e}`),
      ],
    };
  }, [booksText, twoBText]);
  // Row state such as a half-typed note belongs to one comparison only.
  const reviewKey = state.log[0]?.at;

  return (
    <div className="mt-6 space-y-5">
      <Upload state={state} today={today} />
      {compared && (
        <>
          <NextStepBar state={state} results={compared.results} />
          {compared.warnings.length > 0 && (
            <div className="section text-sm">
              <p className="font-semibold text-review">
                Some rows may be incomplete. Check them in the original files.
              </p>
              <ul className="mt-1">
                {compared.warnings.slice(0, 10).map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
              {compared.warnings.length > 10 && (
                <p>And {compared.warnings.length - 10} more.</p>
              )}
            </div>
          )}
          <Summary
            key={`summary-${reviewKey}`}
            state={state}
            results={compared.results}
            today={today}
          />
          <BulkApprove key={`bulk-${reviewKey}`} state={state} results={compared.results} />
          <ReviewQueue key={`queue-${reviewKey}`} state={state} results={compared.results} />
          <SignOff key={`signoff-${reviewKey}`} state={state} results={compared.results} />
        </>
      )}
    </div>
  );
}
