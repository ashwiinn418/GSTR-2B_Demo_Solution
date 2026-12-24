import type { CSSProperties } from "react";
import { formatINR } from "@/lib/format";
import type { MatchResult } from "@/lib/types";

/*
 * Motion follows the Hairline rules: thin strokes and one highlight per drawing, a
 * 700ms ease-out for each change, neighbours starting 30 to 60ms apart, and a
 * resting state that reads as a finished drawing.
 */
const MOVE =
  "duration-700 ease-settle group-data-[state=before]:transition-none motion-reduce:transition-none";

const delay = (ms: number): CSSProperties => ({ transitionDelay: `${ms}ms` });

const vars = (values: Record<`--${string}`, string>, ms: number) =>
  ({ ...values, ...delay(ms) }) as CSSProperties;

/** 01: the rows of both files are read in. */
export function UploadVisual({ books, twoB }: { books: number; twoB: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-8">
      {[
        { name: "Purchase register", count: books },
        { name: "GSTR-2B", count: twoB },
      ].map(({ name, count }, file) => (
        <div key={name}>
          <p className="text-sm font-semibold">{name}</p>
          <div
            aria-hidden="true"
            className="mt-3 rounded-xl border border-ink bg-white p-3 sm:p-4"
          >
            {[92, 74, 86, 68, 80, 60].map((width, i) => (
              <div
                key={i}
                className={`my-2.5 h-px origin-left bg-ink transition-[scale] group-data-[state=before]:scale-x-0 ${MOVE}`}
                style={{ width: `${width}%`, ...delay((file * 3 + i) * 50) }}
              />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">{count} invoices</p>
        </div>
      ))}
    </div>
  );
}

/** 02: punctuation closes up until both spellings are the same. */
export function CleanVisual({ books, twoB }: { books: string; twoB: string }) {
  return (
    <dl className="space-y-5">
      {[
        { from: "Books", value: books },
        { from: "GSTR-2B", value: twoB },
      ].map(({ from, value }) => (
        <div key={from} className="grid grid-cols-[5rem_1fr] items-baseline gap-x-4">
          <dt className="text-sm">{from}</dt>
          <dd>
            <p className="text-sm text-muted">Written as {value}</p>
            <p
              aria-label={`Compared as ${value.replace(/\W/g, "")}`}
              className="mt-1 font-mono text-2xl font-semibold sm:text-4xl"
            >
              {[...value].map((char, i) =>
                /\w/.test(char) ? (
                  <span key={i} aria-hidden="true">
                    {char}
                  </span>
                ) : (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={`inline-block w-0 overflow-hidden align-bottom text-review opacity-0 transition-[width,opacity] group-data-[state=before]:w-[1ch] group-data-[state=before]:opacity-100 ${MOVE}`}
                    style={delay(300 + i * 40)}
                  >
                    {char}
                  </span>
                ),
              )}
            </p>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const ROW = 56;

/** 03: a line is drawn between the two rows of each linked invoice. */
export function MatchVisual({
  same,
  different,
  onlyBooks,
  onlyTwoB,
}: Record<"same" | "different" | "onlyBooks" | "onlyTwoB", MatchResult>) {
  const books = [same.book!, different.book!, onlyBooks.book!];
  const twoB = [different.twoB!, onlyTwoB.twoB!, same.twoB!];
  const links = [
    { result: same, stroke: "stroke-ok", dash: undefined },
    { result: different, stroke: "stroke-review", dash: "5 4" },
  ];
  const middle = (index: number) => index * ROW + ROW / 2;
  const list = (title: string, rows: typeof twoB, unmatched: unknown) => (
    <div>
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-2">
        {rows.map((row) => (
          <li
            key={row.rowNo}
            style={{ height: ROW }}
            className="flex flex-col justify-center text-sm leading-5"
          >
            <span className="font-semibold">{row.raw["Invoice No"]}</span>
            {row === unmatched ? (
              <span className="text-missing">No match</span>
            ) : (
              <span className="tabular-nums">Tax {formatINR(row.tax!)}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div>
      <div className="grid grid-cols-[auto_minmax(3rem,1fr)_auto] gap-x-3 sm:gap-x-5">
        {list("Books", books, onlyBooks.book)}
        <div aria-hidden="true" className="relative mt-7" style={{ height: ROW * 3 }}>
          {links.map(({ result, stroke, dash }, i) => (
            <svg
              key={result.id}
              viewBox={`0 0 100 ${ROW * 3}`}
              preserveAspectRatio="none"
              className={`absolute inset-0 size-full transition-[clip-path] [clip-path:inset(0)] group-data-[state=before]:[clip-path:inset(0_100%_0_0)] ${MOVE}`}
              style={delay(200 + i * 400)}
            >
              <line
                x1="0"
                x2="100"
                y1={middle(books.indexOf(result.book!))}
                y2={middle(twoB.indexOf(result.twoB!))}
                vectorEffect="non-scaling-stroke"
                strokeDasharray={dash}
                strokeWidth="1.5"
                className={stroke}
              />
            </svg>
          ))}
        </div>
        {list("GSTR-2B", twoB, onlyTwoB.twoB)}
      </div>
      <ul className="mt-4 space-y-1 text-sm">
        <li>
          <span className="font-semibold text-ok">Solid line:</span> everything agrees
        </li>
        <li>
          <span className="font-semibold text-review">Dashed line:</span>{" "}
          {different.reasons[0].replace(/^Tax/, "tax").replace(/ \(.*/, "")}
        </li>
      </ul>
    </div>
  );
}

const PITCH = 10;
const STACK_PITCH = 6;

/** 04: every sample invoice slides from one pile into its real outcome. */
export function SortVisual({ results }: { results: MatchResult[] }) {
  const count = (status: MatchResult["status"]) =>
    results.filter((r) => r.status === status).length;
  const columns = [
    {
      title: "High confidence",
      todo: "Approve together",
      border: "border-ok bg-ok-bg",
      // The pile starts in the middle column.
      dx: "calc(100% + var(--gap))",
      has: (r: MatchResult) => r.status === "HIGH CONFIDENCE",
    },
    {
      title: "Needs review",
      todo: "Check each one",
      border: "border-review bg-review-bg",
      dx: "0px",
      has: (r: MatchResult) => r.status === "NEEDS REVIEW",
    },
    {
      title: "Missing",
      todo: `${count("MISSING IN 2B")} in 2B, ${count("MISSING IN BOOKS")} in books`,
      border: "border-missing bg-missing-bg",
      dx: "calc(-100% - var(--gap))",
      has: (r: MatchResult) => r.status.startsWith("MISSING"),
    },
  ];
  const tallest = Math.max(...columns.map((c) => results.filter(c.has).length));

  return (
    <div className="grid grid-cols-3 gap-x-(--gap) [--gap:0.75rem] sm:[--gap:1.5rem]">
      {columns.map(({ title, todo, border, dx, has }) => {
        const rows = results.filter(has);
        return (
          // Shared rows keep the piles level when a heading wraps.
          <div key={title} className="row-span-4 grid grid-rows-subgrid">
            <p className="text-3xl font-semibold tabular-nums sm:text-4xl">{rows.length}</p>
            <p className="mt-1 text-sm font-semibold">{title}</p>
            <p className="text-sm text-muted">{todo}</p>
            <div aria-hidden="true" className="mt-3" style={{ height: tallest * PITCH }}>
              {rows.map((r, i) => {
                const order = results.indexOf(r);
                return (
                  <div
                    key={r.id}
                    className={`h-1.5 rounded-full border transition-[translate] group-data-[state=before]:translate-x-(--dx) group-data-[state=before]:translate-y-(--dy) ${border} ${MOVE}`}
                    style={{
                      marginBottom: PITCH - 6,
                      ...vars(
                        { "--dx": dx, "--dy": `${order * STACK_PITCH - i * PITCH}px` },
                        order * 30,
                      ),
                    }}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** 05: a decision adds a row to the audit log. */
export function AuditVisual({
  decided,
  approved,
}: Record<"decided" | "approved", MatchResult>) {
  const invoiceNo = decided.book!.raw["Invoice No"];
  const cell =
    "grid grid-cols-[1fr_1fr] gap-x-4 gap-y-0.5 py-3 text-sm sm:grid-cols-[4rem_1fr_1.4fr]";
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="font-semibold">
          {decided.book!.raw["Vendor Name"]}, {invoiceNo}
        </p>
        <p className="pill bg-ok-bg text-ok">Accepted</p>
      </div>
      <p className="mt-6 text-sm font-semibold">Audit log</p>
      <div className="mt-2 rounded-xl border border-line bg-white px-4">
        <div
          className={`grid grid-rows-[1fr] transition-[grid-template-rows,opacity] group-data-[state=before]:grid-rows-[0fr] group-data-[state=before]:opacity-0 ${MOVE}`}
          style={delay(400)}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={`border-b border-line font-semibold ${cell}`}>
              <span>Asha</span>
              <span>Accept, {invoiceNo}</span>
              <span className="col-span-2 sm:col-span-1">Claim the 2B amount only</span>
            </div>
          </div>
        </div>
        <div className={`border-b border-line ${cell}`}>
          <span>Asha</span>
          <span>Accept (bulk), {approved.book!.raw["Invoice No"]}</span>
        </div>
        <div className={cell}>
          <span>Asha</span>
          <span>Compared files</span>
          <span className="col-span-2 sm:col-span-1">November 2026</span>
        </div>
      </div>
    </div>
  );
}
