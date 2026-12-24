"use client";

import { useRef, useState } from "react";
import { parseBooksCsv, parseTwoBCsv } from "@/lib/csv";
import {
  changeMonth,
  formatMonth,
  shiftMonth,
  startReview,
  type ReviewState,
  type UploadedFile,
} from "@/lib/review";
import { ConfirmButton } from "./confirm-button";
import { StepHeading } from "./step-heading";
import { update } from "./use-review";

const SAMPLE_MONTH = "2026-11";

function monthOptions(today: string, selected: string): string[] {
  const months = Array.from({ length: 24 }, (_, i) => shiftMonth(today.slice(0, 7), -i));
  return months.includes(selected) ? months : [selected, ...months];
}

/** Stops only what would make the comparison meaningless. */
function findProblems(books: UploadedFile, twoB: UploadedFile): string[] {
  if (books.text === twoB.text) {
    return ["Both files are the same. Choose the purchase register and the GSTR-2B file."];
  }
  const check = (label: string, out: { rows: unknown[]; errors: string[] }) =>
    out.rows.length > 0
      ? []
      : [`${label}: ${out.errors[0] ?? "no invoices found in this file"}`];
  return [
    ...check("Purchase register", parseBooksCsv(books.text)),
    ...check("GSTR-2B", parseTwoBCsv(twoB.text)),
  ];
}

async function fetchSample(name: string): Promise<UploadedFile> {
  const response = await fetch(`/samples/${name}`);
  if (!response.ok) throw new Error(`Could not load ${name}`);
  return { name, text: await response.text() };
}

export function Upload({ state, today }: { state: ReviewState; today: string }) {
  const [name, setName] = useState(state.reviewer);
  const [editingName, setEditingName] = useState(!state.reviewer);
  const [replacing, setReplacing] = useState(false);
  const [books, setBooks] = useState<File | null>(null);
  const [twoB, setTwoB] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const nameInput = useRef<HTMLInputElement>(null);
  const month = state.month || shiftMonth(today.slice(0, 7), -1);

  function saveName(): boolean {
    const trimmed = name.trim();
    if (!trimmed) {
      setErrors(["Enter your name. It is saved with every decision."]);
      nameInput.current?.focus();
      return false;
    }
    if (trimmed !== state.reviewer) update((s) => ({ ...s, reviewer: trimmed }));
    setEditingName(false);
    return true;
  }

  async function compare(load: () => Promise<[UploadedFile, UploadedFile]>, forMonth: string) {
    setErrors([]);
    if (!saveName()) return;
    try {
      const [booksFile, twoBFile] = await load();
      const problems = findProblems(booksFile, twoBFile);
      if (problems.length > 0) {
        setErrors(problems);
        return;
      }
      update((s) =>
        startReview(
          { ...s, month: forMonth },
          { books: booksFile, twoB: twoBFile },
          new Date().toISOString(),
        ),
      );
      setReplacing(false);
      setBooks(null);
      setTwoB(null);
    } catch {
      setErrors(["The files could not be read. Try again."]);
    }
  }

  function compareUploads() {
    if (!books || !twoB) {
      if (saveName()) setErrors(["Choose both CSV files, or load the sample data."]);
      return;
    }
    const read = async (file: File) => ({ name: file.name, text: await file.text() });
    void compare(() => Promise.all([read(books), read(twoB)]), month);
  }

  const showFiles = !state.files || replacing;

  return (
    <section aria-labelledby="upload-heading" className="section">
      <StepHeading id="upload-heading" done={!showFiles}>
        1. Upload
      </StepHeading>

      <div className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <div>
          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (saveName()) setErrors([]);
              }}
            >
              <label htmlFor="reviewer" className="block text-sm font-semibold">
                Your name
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="reviewer"
                  ref={nameInput}
                  className="field"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-describedby="reviewer-help"
                />
                {state.reviewer && (
                  <button type="submit" className="btn">
                    Save
                  </button>
                )}
              </div>
              <p id="reviewer-help" className="mt-1 text-sm text-muted">
                Saved with every decision in the audit log.
              </p>
            </form>
          ) : (
            <>
              <p className="text-sm font-semibold">Reviewer</p>
              <p className="mt-1 flex items-center gap-3 text-sm">
                {state.reviewer}
                <button type="button" className="btn" onClick={() => setEditingName(true)}>
                  Change name
                </button>
              </p>
            </>
          )}
        </div>

        <div>
          <label htmlFor="month" className="block text-sm font-semibold">
            Month
          </label>
          <select
            id="month"
            className="field mt-1"
            value={month}
            onChange={(e) =>
              update((s) => changeMonth(s, e.target.value, new Date().toISOString()))
            }
          >
            {monthOptions(today, month).map((m) => (
              <option key={m} value={m}>
                {formatMonth(m)}
              </option>
            ))}
          </select>
        </div>

        {showFiles && (
          <>
            <FileInput
              id="books"
              label="Purchase register (CSV)"
              help="Vendor Name, Vendor GSTIN, Invoice No, Invoice Date, Taxable Value, IGST, CGST, SGST, Description, HSN"
              onChange={setBooks}
            />
            <FileInput
              id="twob"
              label="GSTR-2B (CSV)"
              help="Vendor Name, Vendor GSTIN, Invoice No, Invoice Date, Taxable Value, IGST, CGST, SGST"
              onChange={setTwoB}
            />
          </>
        )}
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="mt-4 text-sm text-missing">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      {showFiles ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={compareUploads}>
            Compare files
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              void compare(
                () =>
                  Promise.all([
                    fetchSample("purchase-register.csv"),
                    fetchSample("gstr-2b.csv"),
                  ]),
                SAMPLE_MONTH,
              )
            }
          >
            Load sample data
          </button>
          {replacing && (
            <button type="button" className="btn" onClick={() => setReplacing(false)}>
              Keep current files
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <p className="break-all">
            Comparing {state.files!.books.name} with {state.files!.twoB.name}.
          </p>
          <ConfirmButton
            label="Change files"
            question="New files replace all decisions and the audit log."
            confirmLabel="Choose new files"
            onConfirm={() => setReplacing(true)}
          />
        </div>
      )}
    </section>
  );
}

function FileInput({
  id,
  label,
  help,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  onChange: (file: File | null) => void;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept=".csv,text/csv"
        className="field mt-1 file:mr-3 file:cursor-pointer file:border-0 file:bg-transparent file:font-semibold"
        aria-describedby={`${id}-help`}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      <p id={`${id}-help`} className="mt-1 text-sm text-muted">
        Columns: {help}
      </p>
    </div>
  );
}
