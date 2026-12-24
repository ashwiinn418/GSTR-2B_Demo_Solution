"use client";

import { wholeRupees } from "@/lib/format";
import { itcTotals, nextStep, type ReviewState } from "@/lib/review";
import type { MatchResult } from "@/lib/types";
import { AnimatedNumber } from "./animated-number";

/** Stays in view: what to do now, and what each decision does to the totals. */
export function NextStepBar({
  state,
  results,
}: {
  state: ReviewState;
  results: MatchResult[];
}) {
  const { text, target } = nextStep(state, results);
  const itc = itcTotals(results, state);
  return (
    <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl bg-brand-deep px-4 py-2 text-white sm:px-6">
      <p role="status">
        {target ? (
          <>
            Next:{" "}
            <a
              href={`#${target}`}
              className="inline-block py-2 font-semibold underline underline-offset-4 focus-visible:outline-white"
            >
              {text}
            </a>
          </>
        ) : (
          <span className="inline-block py-2 font-semibold">{text}</span>
        )}
      </p>
      <p className="flex gap-x-5 text-sm tabular-nums">
        <span>
          Ready <AnimatedNumber value={itc.ready} format={wholeRupees} />
        </span>
        <span>
          At risk <AnimatedNumber value={itc.atRisk} format={wholeRupees} />
        </span>
      </p>
    </div>
  );
}
