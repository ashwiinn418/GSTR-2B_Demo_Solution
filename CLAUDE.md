# ITC Sign-off – GSTR-2B review tool (prototype for a PM assignment)

## Problem (from user research with 3 GST practitioners + online CA forums)
CA firms can already auto-match GSTR-2B with the purchase register (Winman, Zoho Books, ClearTax),
but they still review everything by hand because they are accountable for every ITC claim.
Goal: shrink review to only doubtful invoices, explain every flag, and record every decision for audits.

## Users
GST accountant / CA-firm staff reviewing one client's GSTIN for one month.

## Scope (v1)
IN: upload 2 CSVs → match → summary → review queue → audit log & sign-off export.
OUT: GSTR-1 filing, GST portal/GSP APIs, logins, multi-client, client upload portal, real 2B JSON import.
(The client app on the How it works page is a concept only, labelled "not built yet".)

## Hosting constraints (Vercel)
- Everything runs in the browser. No backend, no database, no API routes, no env secrets.
- No runtime AI/LLM calls in v1 (rules generate all reasons).
- Audit log + decisions stored in localStorage (per browser). Wrap all reads/writes in try/catch.
- Must pass `next build` with no errors. Static-friendly pages only.
- Future (not now): Postgres/Neon for shared audit log, GSP API for live 2B.

## Stack
Next.js (App Router) + TypeScript + Tailwind, PapaParse for CSV, Vitest for tests.

## Data (CSV columns)
Purchase register (books): Vendor Name, Vendor GSTIN, Invoice No, Invoice Date, Taxable Value, IGST, CGST, SGST, Description, HSN
GSTR-2B (simplified CSV): Vendor Name, Vendor GSTIN, Invoice No, Invoice Date, Taxable Value, IGST, CGST, SGST
- Dates: accept DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD (Indian = day first).
- Amounts: strip ₹ and commas. tax = IGST + CGST + SGST.
- Display money in Indian format (₹1,00,000) using Intl en-IN.

## Matching rules (Fellegi–Sunter style record linkage)
Never modify raw rows; add derived fields (cleanNo, parsedDate, tax).
cleanNo = uppercase, remove spaces / - . _ , strip leading zeros.
Block on vendor GSTIN. Each 2B row links to at most ONE book row (one-to-one).
Pass 1 (exact key): same GSTIN + same cleanNo →
   tax & taxable within ±₹1 AND same date → HIGH CONFIDENCE
   else → NEEDS REVIEW with reason ("Tax differs by ₹X (books ₹A, 2B ₹B)", "Date differs: …")
   Total tax within ±₹1 but under different heads (IGST vs CGST+SGST) → NEEDS REVIEW:
   "Tax head differs: IGST ₹X in 2B vs CGST+SGST ₹Y in books — check place of supply"
Pass 2 (probable, leftovers only): same GSTIN + tax within ±₹1 + same date + cleanNo edit distance ≤ 2
   → NEEDS REVIEW: "Probably same invoice, number written differently (A vs B)"
Leftovers: books only → MISSING IN 2B ("Supplier hasn't reported this invoice")
           2B only    → MISSING IN BOOKS ("In 2B but not recorded in books")
Extra flags (any flag moves HIGH → NEEDS REVIEW):
- Possible blocked credit: description contains car, motor vehicle, food, catering, restaurant, gift, mobile, phone, club, or HSN starts 8703/8517, or SAC starts 9963.
- Invalid GSTIN: must match /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/ AND checksum:
  chars "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"; for first 14 chars, factor alternates 1,2,1,2…;
  p = value*factor; sum += floor(p/36) + (p % 36); check = (36 - (sum % 36)) % 36; 15th char must equal chars[check].
- Duplicate in books: same GSTIN + cleanNo appears twice in books.
Suggested action per result: Approve / Keep pending + follow up vendor / Check & accept / Record or reject / Confirm business use.
Rules decide; text only explains.

## Screens
1. Upload: two file inputs + "Load sample data" button + month picker.
2. Summary: counts per status, ITC ready to claim vs ITC at risk, days to GSTR-3B due (20th of next month, monthly filers).
3. Bulk approve: approve all HIGH CONFIDENCE, after showing 5 random ones to spot-check.
4. Review queue: one row per doubtful invoice, books vs 2B side by side, differing field highlighted, reason, suggested action,
   buttons Accept / Reject / Keep pending / Follow up vendor. A note is REQUIRED when the choice differs from the suggestion.
5. Audit log & sign-off: every action (who, when, action, note). Reviewer name asked once. "Sign off month" → export CSV report.

## UI
Inter font. Near-black and grey for text, borders and tints. Dark green only for main buttons and accents, not text.
Lighter green, amber and red only for status. Each step sits in a white rounded panel; buttons are fully rounded.
Both pages share the same top nav and faint dot texture on white. Plain tables, no colour gradients, no icon libraries. Motion only to explain a change; respect prefers-reduced-motion.

## Working rules
- Write/maintain tests for lib/ logic; run `npx vitest run` after every logic change.
- Keep prompts.md (my main prompts) and ai-mistakes.md (what the AI got wrong, how caught, fix) updated.
- Don't add features outside scope without asking.