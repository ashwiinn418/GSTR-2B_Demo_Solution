"use client";

import { useRef, useState } from "react";
import { formatDate, formatINR, formatTaxHeads, formatTimestamp } from "@/lib/format";
import { guidanceFor } from "@/lib/guidance";
import {
  CHOICES,
  cleaningNote,
  decide,
  describe,
  followsSuggestion,
  rowAnchor,
  type Choice,
  type Decision,
  type ReviewState,
} from "@/lib/review";
import type { DiffField, Invoice, MatchResult } from "@/lib/types";
import {
  CHOICE_COLOR,
  CHOICE_EFFECT,
  CHOICE_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
} from "./status";
import { StepHeading } from "./step-heading";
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

  return (
    <section aria-labelledby="queue-heading" className="section">
      <StepHeading id="queue-heading" done={doubtful.length > 0 && left === 0}>
        4. Review queue
      </StepHeading>
      <p className="mt-1 text-sm">
        {doubtful.length === 0
          ? "No doubtful invoices this month."
          : left === 0
            ? `All ${doubtful.length} doubtful invoices are decided.`
            : `${left} of ${doubtful.length} doubtful invoices left to decide. The suggested button has a dark border.`}
      </p>
      {doubtful.length > 0 && (
        <dl className="mt-4 mb-6 grid gap-x-10 gap-y-1 rounded-xl bg-tint p-4 text-sm lg:grid-cols-2">
          {CHOICES.map((choice) => (
            <div key={choice}>
              <dt className="inline font-semibold">{choice}:</dt>{" "}
              <dd className="inline">{CHOICE_EFFECT[choice]}</dd>
            </div>
          ))}
        </dl>
      )}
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
    <li
      id={rowAnchor(result)}
      className="scroll-mt-28 border-b border-line py-5 last:border-b-0 last:pb-0 sm:scroll-mt-20"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="min-w-0 font-semibold break-words">
          {vendor}, {invoiceNo || "no invoice number"}
        </h3>
        <p
          className={`pill transition-colors duration-700 ease-settle motion-reduce:transition-none ${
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
              <h4 className="text-sm font-semibold">Why it is here</h4>
              <ul className="mt-1 space-y-1 text-sm">
                {result.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
                {cleaned && <li>{cleaned}</li>}
              </ul>
              <h4 className="mt-3 text-sm font-semibold">What to do</h4>
              <ul className="mt-1 space-y-1 text-sm">
                {guidanceFor(result).map((todo) => (
                  <li key={todo}>{todo}</li>
                ))}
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
  { field: "taxHead", label: "Tax head", show: (i) => formatTaxHeads(i.igst, i.cgstSgst) },
];

function Comparison({ result }: { result: MatchResult }) {
  const { book, twoB, diffFields } = result;
  return (
    <div className="self-start overflow-hidden rounded-xl border border-line">
      <table className="grid-table table-fixed [&_th:first-child]:pl-3 [&_thead]:bg-tint [&_tr:last-child>*]:border-b-0 [&_thead_th]:border-b!">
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
            // Only worth a row when it is the problem.
            if (field === "taxHead" && !differs) return null;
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
    </div>
  );
}

const Absent = ({ children }: { children: string }) => (
  <span className="text-missing">{children}</span>
);
