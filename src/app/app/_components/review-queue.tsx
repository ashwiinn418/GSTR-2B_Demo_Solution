"use client";

import { useRef, useState } from "react";
import { formatDate, formatINR, formatTimestamp, wholeRupees } from "@/lib/format";
import {
  CHOICES,
  cleaningNote,
  decide,
  describe,
  followsSuggestion,
  itcTotals,
  type Choice,
  type Decision,
  type ReviewState,
} from "@/lib/review";
import type { DiffField, Invoice, MatchResult } from "@/lib/types";
import { AnimatedNumber } from "./animated-number";
import { CHOICE_COLOR, CHOICE_LABEL, STATUS_COLOR, STATUS_LABEL } from "./status";
import { update } from "./use-review";

export function ReviewQueue({
  state,
  results,
}: {
  state: ReviewState;
  results: MatchResult[];
}) {
  const doubtful = results.filter((r) => r.status !== "HIGH CONFIDENCE");
  const left = doubtful.filter((r) => !state.decisions[r.id]).length;
  const itc = itcTotals(results, state);

  return (
    <section aria-labelledby="queue-heading">
      <h2 id="queue-heading" className="text-lg font-semibold">
        4. Review queue
      </h2>
      {/* Stays in view so each decision can be seen changing the totals. */}
      <div className="sticky top-0 z-10 mt-1 flex flex-wrap gap-x-6 gap-y-1 bg-white py-3 text-sm">
        <p role="status">
          {doubtful.length === 0
            ? "No doubtful invoices this month."
            : left === 0
              ? `All ${doubtful.length} doubtful invoices are decided.`
              : `${left} of ${doubtful.length} doubtful invoices left to decide.`}
        </p>
        <p className="tabular-nums">
          Ready <AnimatedNumber value={itc.ready} format={wholeRupees} />
        </p>
        <p className="tabular-nums">
          At risk <AnimatedNumber value={itc.atRisk} format={wholeRupees} />
        </p>
      </div>
      {doubtful.length > 0 && (
        <ul className="border-t border-line">
          {doubtful.map((r) => (
            <QueueRow key={r.id} result={r} decision={state.decisions[r.id]} />
          ))}
        </ul>
      )}
    </section>
  );
}

function QueueRow({ result, decision }: { result: MatchResult; decision?: Decision }) {
  const [note, setNote] = useState(decision?.note ?? "");
  const [changing, setChanging] = useState(false);
  const [needsNote, setNeedsNote] = useState<Choice | null>(null);
  const noteInput = useRef<HTMLInputElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);

  const { vendor, invoiceNo } = describe(result);
  const open = !decision || changing;
  const cleaned = cleaningNote(result);
  const noteId = `note-${result.id}`;

  function choose(choice: Choice) {
    if (!note.trim() && !followsSuggestion(result, choice)) {
      setNeedsNote(choice);
      noteInput.current?.focus();
      return;
    }
    update((s) => decide(s, result, choice, note, new Date().toISOString()));
    setNeedsNote(null);
    setChanging(false);
    // The buttons are about to fold away, so keep the keyboard in this row.
    requestAnimationFrame(() => changeButton.current?.focus({ preventScroll: true }));
  }

  return (
    <li className="border-b border-line py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="min-w-0 font-semibold break-words">
          {vendor}, {invoiceNo || "no invoice number"}
        </h3>
        <p
          className={`text-sm font-semibold transition-colors duration-700 ease-settle motion-reduce:transition-none ${
            decision ? CHOICE_COLOR[decision.choice] : STATUS_COLOR[result.status]
          }`}
        >
          {/* Naming both ends says what changed, not just where it landed. */}
          {decision
            ? `${STATUS_LABEL[result.status]} → ${CHOICE_LABEL[decision.choice]}`
            : STATUS_LABEL[result.status]}
        </p>
      </div>

      {decision && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
          <p className="min-w-0 break-words">
            {decision.reviewer}, {formatTimestamp(decision.at)}
            {decision.note && `. Note: ${decision.note}`}
          </p>
          <button
            ref={changeButton}
            type="button"
            className="btn"
            aria-expanded={changing}
            onClick={() => {
              setNote(decision.note);
              setNeedsNote(null);
              setChanging(!changing);
            }}
          >
            {changing ? "Keep decision" : "Change decision"}
          </button>
        </div>
      )}

      {/* Folds shut once decided, so the row visibly leaves the work still to do. */}
      <div
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-700 ease-settle motion-reduce:transition-none ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        {/* The side padding leaves room for focus outlines inside the clipped area. */}
        <div className="-mx-1 min-h-0 overflow-hidden px-1">
          <div className="grid gap-x-10 gap-y-4 pt-3 pb-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Comparison result={result} />
            <div>
              <ul className="space-y-1 text-sm">
                {result.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
                {cleaned && <li>{cleaned}</li>}
              </ul>
              <p className="mt-3 text-sm">
                Suggested: <strong>{result.suggestedAction}</strong>
              </p>

              <label htmlFor={noteId} className="mt-3 block text-sm font-semibold">
                Note
              </label>
              <input
                id={noteId}
                ref={noteInput}
                className={`field mt-1 ${needsNote ? "border-missing" : ""}`}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setNeedsNote(null);
                }}
                aria-invalid={needsNote !== null}
                aria-describedby={`${noteId}-help`}
              />
              <p
                id={`${noteId}-help`}
                role={needsNote ? "alert" : undefined}
                className={`mt-1 text-sm ${needsNote ? "text-missing" : "text-muted"}`}
              >
                {needsNote
                  ? `Add a note to choose "${needsNote}", because it differs from the suggestion.`
                  : "Needed only if your choice differs from the suggestion."}
              </p>

              <div className="mt-3 flex flex-wrap gap-2 pb-1">
                {CHOICES.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className={`btn ${followsSuggestion(result, choice) ? "btn-strong" : ""}`}
                    onClick={() => choose(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

const amount = (value: number | null, raw: string) =>
  value === null ? `Unreadable: ${raw || "blank"}` : formatINR(value);

const FIELDS: { field: DiffField; label: string; show: (inv: Invoice) => string }[] = [
  { field: "invoiceNo", label: "Invoice no", show: (i) => i.raw["Invoice No"] || "Blank" },
  {
    field: "date",
    label: "Date",
    show: (i) =>
      i.parsedDate
        ? formatDate(i.parsedDate)
        : `Unreadable: ${i.raw["Invoice Date"] || "blank"}`,
  },
  {
    field: "taxable",
    label: "Taxable value",
    show: (i) => amount(i.taxable, i.raw["Taxable Value"]),
  },
  {
    field: "tax",
    label: "Tax",
    show: (i) => amount(i.tax, [i.raw.IGST, i.raw.CGST, i.raw.SGST].join(" / ")),
  },
];

function Comparison({ result }: { result: MatchResult }) {
  const { book, twoB, diffFields } = result;
  return (
    <table className="grid-table table-fixed self-start [&_th:first-child]:pl-2">
      <caption className="sr-only">Books compared with GSTR-2B</caption>
      <thead>
        <tr>
          <th scope="col" className="w-[28%]">
            Field
          </th>
          <th scope="col">Books</th>
          <th scope="col">GSTR-2B</th>
        </tr>
      </thead>
      <tbody>
        {FIELDS.map(({ field, label, show }) => {
          const differs = diffFields.includes(field);
          const cell = `break-words tabular-nums ${differs ? "font-semibold" : ""}`;
          return (
            <tr key={field} className={differs ? "bg-review-bg" : ""}>
              <th scope="row" className="font-normal!">
                {label}
                {differs && <span className="block font-semibold text-review">Differs</span>}
              </th>
              <td className={cell}>{book ? show(book) : <Absent>Not in books</Absent>}</td>
              <td className={cell}>{twoB ? show(twoB) : <Absent>Not in 2B</Absent>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const Absent = ({ children }: { children: string }) => (
  <span className="text-missing">{children}</span>
);
