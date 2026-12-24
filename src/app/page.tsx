import Link from "next/link";
import { GUIDE } from "@/lib/guidance";
import { matchSampleData } from "@/lib/sample-data";
import type { MatchResult } from "@/lib/types";
import { FutureScope } from "./_components/future-scope/future-scope";
import { HeroPreview } from "./_components/hero-preview";
import { SiteHeader } from "./_components/site-header";
import { PauseLoops, StepLoops, StepPanel } from "./_components/step-panel";
import {
  AuditVisual,
  CleanVisual,
  MatchVisual,
  SortVisual,
  UploadVisual,
} from "./_components/step-visuals";
import { WordPill } from "./_components/word-pill";

const { books, twoB, results } = matchSampleData();

/** Fails the build if the sample files no longer contain the example. */
function example(invoiceNo: string, status: MatchResult["status"]): MatchResult {
  const found = results.find(
    (r) => (r.book ?? r.twoB)!.raw["Invoice No"] === invoiceNo && r.status === status,
  );
  if (!found) throw new Error(`Sample data has no ${status} invoice ${invoiceNo}`);
  return found;
}

const cleaned = example("INV/24/001", "HIGH CONFIDENCE");
const taxDiffers = example("SPM/1063", "NEEDS REVIEW");
const count = (test: (r: MatchResult) => boolean) => results.filter(test).length;
const high = count((r) => r.status === "HIGH CONFIDENCE");
const review = count((r) => r.status === "NEEDS REVIEW");
const missing = count((r) => r.status.startsWith("MISSING"));

const STEPS = [
  {
    title: "Add your two files",
    text: "Export the purchase register and GSTR-2B for one month as CSV files.",
    you: "Enter your name, pick the month and choose both files.",
    label: "Rows being read from both files",
    duration: 1100,
    visual: <UploadVisual books={books.length} twoB={twoB.length} />,
  },
  {
    title: "Invoice numbers are cleaned",
    text: "Spaces, slashes and dashes are ignored, so the same number typed two ways still matches. Your original entry is never changed.",
    you: "Nothing. The tool shows where it did this.",
    label: "INV/24/001 becoming INV24001",
    duration: 1300,
    visual: (
      <CleanVisual
        books={cleaned.book!.raw["Invoice No"]}
        twoB={cleaned.twoB!.raw["Invoice No"]}
      />
    ),
  },
  {
    title: "Each invoice is matched",
    text: "Both sides must have the same vendor GSTIN. Then the number, date, taxable value and tax are compared.",
    you: "Nothing. Every difference is written down for you.",
    label: "Lines joining matched invoices",
    duration: 1300,
    visual: (
      <MatchVisual
        same={cleaned}
        different={taxDiffers}
        onlyBooks={example("NPH/583", "MISSING IN 2B")}
        onlyTwoB={example("VL0131", "MISSING IN BOOKS")}
      />
    ),
  },
  {
    title: "Doubtful invoices are set apart",
    text: `In the sample data, ${high} of ${results.length} invoices match fully. The other ${review + missing} need your attention.`,
    you: "Spot-check 5 matches and approve them all. Then work through the rest.",
    label: "Sample invoices moving into three groups",
    duration: results.length * 30 + 700,
    visual: <SortVisual results={results} />,
  },
  {
    title: "Your decisions are recorded",
    text: "The audit log keeps who decided, when, and why. If you go against the suggestion, a note is required.",
    you: "Decide every invoice, then sign off the month to download the report.",
    label: "A decision appearing in the audit log",
    duration: 1100,
    visual: (
      <AuditVisual decided={taxDiffers} approved={example("MFS-88", "HIGH CONFIDENCE")} />
    ),
  },
];

const PRIMARY_LINK = "btn btn-primary inline-flex items-center px-6 text-base";
const WIDTH = "mx-auto max-w-6xl px-4 sm:px-6";

export default function Home() {
  return (
    <div>
      <SiteHeader current="home" />

      <main>
        <section className="dots relative isolate overflow-hidden">
          {/* The window stands across white and grey, which also marks where the hero ends. */}
          <div className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-tint sm:h-64" />
          <div className={`pt-14 pb-14 text-center sm:pt-20 lg:pb-20 ${WIDTH}`}>
            <h1 className="text-[2.6rem] leading-[1.12] font-semibold tracking-tighter sm:text-6xl lg:text-7xl lg:leading-[1.1]">
              <span className="sr-only">
                Match, review and sign off every ITC claim before you file
              </span>
              <span aria-hidden="true">
                <span className="mb-1.5 block sm:mb-0 sm:inline">
                  <WordPill />
                </span>{" "}
                every ITC claim
                <span className="block">before you file</span>
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-pretty">
              Compare your purchase register with GSTR-2B. You check only the doubtful
              invoices, and each one comes with a reason.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/app" className={PRIMARY_LINK}>
                Open the review tool
              </Link>
              <a
                href="#how-it-works"
                className="btn btn-strong inline-flex items-center px-6 text-base"
              >
                See how it works
              </a>
            </div>
            <p className="mt-4 text-sm text-muted">
              Sample data included. Your files stay in your browser.
            </p>
            <div className="mt-12">
              <HeroPreview
                results={results}
                open={taxDiffers}
                next={example("SE/0466", "NEEDS REVIEW")}
              />
            </div>
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-heading" className="dots">
          <div className={`py-16 lg:py-24 ${WIDTH}`}>
            <StepLoops>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2
                  id="how-heading"
                  className="text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  How it works
                </h2>
                <PauseLoops />
              </div>
              <ol className="mt-10 space-y-14 lg:space-y-20">
                {STEPS.map(({ title, text, you, label, duration, visual }, i) => (
                  <li
                    key={title}
                    className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
                  >
                    <div>
                      <p className="pill bg-tint text-ink tabular-nums">Step 0{i + 1}</p>
                      <h3 className="mt-3 text-2xl font-semibold tracking-tight text-balance">
                        {title}
                      </h3>
                      <p className="mt-3 max-w-md text-pretty">{text}</p>
                      <p className="mt-4 max-w-md text-pretty">
                        <span className="font-semibold">What you do:</span> {you}
                      </p>
                    </div>
                    <StepPanel label={label} duration={duration}>
                      {visual}
                    </StepPanel>
                  </li>
                ))}
              </ol>
            </StepLoops>
          </div>
        </section>

        <section aria-labelledby="look-heading" className="bg-tint">
          <div className={`py-16 lg:py-24 ${WIDTH}`}>
            <h2
              id="look-heading"
              className="text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              What to look for
            </h2>
            <p className="mt-3 max-w-xl text-pretty">
              The tool repeats this advice beside each doubtful invoice.
            </p>
            <dl className="mt-8 rounded-2xl border border-line bg-white px-4 sm:px-6">
              {Object.values(GUIDE).map(({ see, todo }) => (
                <div
                  key={see}
                  className="grid gap-x-16 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
                >
                  <dt className="font-semibold">{see}</dt>
                  <dd className="text-pretty">{todo}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <FutureScope />

        <section aria-labelledby="try-heading" className="bg-brand-deep text-white">
          <div className={`py-16 lg:py-24 ${WIDTH}`}>
            <h2 id="try-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Try it with the sample data
            </h2>
            <p className="mt-3 max-w-xl text-pretty">
              Your decisions are saved in this browser only, so export the report before you
              clear it or change computer. The tool does not file returns or contact vendors.
            </p>
            <Link
              href="/app"
              className="btn mt-6 inline-flex items-center border-white px-6 text-base font-semibold text-ink hover:bg-tint focus-visible:outline-white"
            >
              Open the review tool
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
