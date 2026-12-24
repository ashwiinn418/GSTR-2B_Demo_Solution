import Link from "next/link";
import { formatDate, formatINR, wholeRupees } from "@/lib/format";
import { guidanceFor } from "@/lib/guidance";
import { EMPTY_STATE, itcTotals } from "@/lib/review";
import type { MatchResult, Status } from "@/lib/types";
import { STATUS_COLOR, STATUS_LABEL } from "../app/_components/status";

const STATUSES = Object.keys(STATUS_LABEL) as Status[];

/**
 * A still picture of the review screen, drawn from the real sample results. It links to
 * the tool for people who click it; the button above is the link for everyone else.
 */
export function HeroPreview({
  results,
  open,
  next,
}: {
  results: MatchResult[];
  open: MatchResult;
  next: MatchResult;
}) {
  const itc = itcTotals(results, EMPTY_STATE);
  const doubtful = results.filter((r) => r.status !== "HIGH CONFIDENCE").length;
  const { book, twoB } = open;
  const fields = [
    ["Invoice no", book!.raw["Invoice No"], twoB!.raw["Invoice No"], false],
    ["Date", formatDate(book!.parsedDate!), formatDate(twoB!.parsedDate!), false],
    ["Taxable value", formatINR(book!.taxable!), formatINR(twoB!.taxable!), false],
    ["Tax", formatINR(book!.tax!), formatINR(twoB!.tax!), true],
  ] as const;
  const title = (r: MatchResult) =>
    `${r.book!.raw["Vendor Name"]}, ${r.book!.raw["Invoice No"]}`;

  return (
    <Link
      href="/app"
      aria-hidden="true"
      tabIndex={-1}
      className="block overflow-hidden rounded-2xl border border-line bg-white text-left text-sm shadow-[0_24px_60px_-24px_rgb(23_25_24/0.3)] transition-colors hover:border-ink"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
        <span className="font-semibold">ITC Sign-off</span>
        <span className="text-muted">November 2026, sample data</span>
      </div>
      <div className="grid md:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden border-r border-line bg-tint p-5 md:block">
          <p className="text-muted">ITC ready to claim</p>
          <p className="text-xl font-semibold tabular-nums">{wholeRupees(itc.ready)}</p>
          <p className="mt-3 text-muted">ITC at risk</p>
          <p className="text-xl font-semibold tabular-nums">{wholeRupees(itc.atRisk)}</p>
          <ul className="mt-6 space-y-2">
            {STATUSES.map((status) => (
              <li key={status} className="flex items-center justify-between">
                <span className={`pill px-2.5! py-0.5! ${STATUS_COLOR[status]}`}>
                  {STATUS_LABEL[status]}
                </span>
                <span className="font-semibold tabular-nums">
                  {results.filter((r) => r.status === status).length}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 sm:p-5">
          <p className="rounded-xl bg-brand-deep px-4 py-2.5 text-white">
            Next: <span className="font-semibold">Decide {doubtful} doubtful invoices</span>
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-semibold">{title(open)}</p>
            <span className={`pill ${STATUS_COLOR[open.status]}`}>
              {STATUS_LABEL[open.status]}
            </span>
          </div>
          <div className="mt-3 grid gap-x-8 gap-y-4 lg:grid-cols-2">
            <div className="self-start overflow-hidden rounded-xl border border-line">
              <div className="grid grid-cols-[1.1fr_1fr_1fr] bg-tint px-3 py-2 font-semibold">
                <span>Field</span>
                <span>Books</span>
                <span>GSTR-2B</span>
              </div>
              {fields.map(([label, inBooks, in2B, differs]) => (
                <div
                  key={label}
                  className={`grid grid-cols-[1.1fr_1fr_1fr] border-t border-line px-3 py-2 tabular-nums ${differs ? "bg-review-bg font-semibold" : ""}`}
                >
                  <span className={differs ? "text-review" : ""}>{label}</span>
                  <span>{inBooks}</span>
                  <span>{in2B}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="font-semibold">Why it is here</p>
              <p className="mt-1">{open.reasons[0]}</p>
              <p className="mt-3 font-semibold">What to do</p>
              <p className="mt-1">{guidanceFor(open)[0]}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="btn btn-strong">Accept</span>
                <span className="btn">Reject</span>
                <span className="btn">Keep pending</span>
              </div>
            </div>
          </div>
          <div className="mt-5 hidden flex-wrap items-center justify-between gap-2 border-t border-line pt-5 sm:flex">
            <p className="text-base font-semibold">{title(next)}</p>
            <span className={`pill ${STATUS_COLOR[next.status]}`}>
              {STATUS_LABEL[next.status]}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
