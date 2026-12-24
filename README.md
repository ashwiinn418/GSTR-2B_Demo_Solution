# ITC Sign-off

A GSTR-2B review tool for CA firms. It matches the purchase register with GSTR-2B, sends only doubtful invoices to a person with a reason for each, and records every decision.

- **Live site:** _add the Vercel link here_
- **Open the tool:** `/app` (click "Load sample data" to try it)
- **How it works:** `/`

## The problem

From talking to three practitioners (a CA with 20+ years of practice, an article assistant and a CA-firm staff member) and reading online CA forums:

- Automatic matching already exists in tools such as Winman, Zoho Books and ClearTax.
- Review is still done by hand, because someone is accountable for every ITC claim.

So the goal is not better matching. It is a shorter review, with a reason for every flag and a record of every decision.

## Approach

The matching follows Fellegi–Sunter record linkage, using fixed rules rather than probability scores.

- **Records are linked, never deleted.** Uploaded rows are never changed.
- **Three outcomes:** linked, not linked, or uncertain.
- **Uncertain pairs go to a person.**
- **Rules decide, text explains.** There are no AI calls in the tool.

## Matching rules

| Step | Rule | Result |
| --- | --- | --- |
| Clean | Uppercase the invoice number, remove spaces and `/ - . _`, drop leading zeros | Used for comparing only |
| Exact pass | Same GSTIN and cleaned number, same date, tax and taxable value within ±₹1 | High confidence |
| Exact pass, with a difference | Same GSTIN and cleaned number, but the date, tax, taxable value or tax head differs | Needs review |
| Probable pass | Leftovers with the same GSTIN and date, tax within ±₹1, number at most 2 characters apart | Needs review |
| Leftovers | Found in one file only | Missing in 2B, or Missing in books |
| Flags | Possible blocked credit, invalid GSTIN (format and checksum), duplicate in books | High confidence becomes Needs review |
| One-to-one | Each 2B row links to at most one books row, closest values first | No invoice is counted twice |

The code is in [`src/lib/match.ts`](src/lib/match.ts).

## Design decisions

- **Format-only differences match automatically.** `INV/24/001` and `INV24001` are high confidence if everything else agrees, and the tool shows that it cleaned the number.
- **Character differences go to review.** `AC/2026/118` and `AC/26/118` are probably the same invoice, but a person confirms it.
- **Same cleaned number is not enough.** `INV/24/001` and `INV/2/4001` clean to the same text, so the amounts and date must agree too.
- **Blank invoice numbers never match each other.**
- **"Car" is matched as a whole word,** so cartons and cargo are not flagged as blocked credit.
- **Tax head mismatch goes to review.** If the total agrees but one side has IGST and the other CGST+SGST, the place of supply needs checking.
- **Going against a suggestion needs a note.** Sign-off is blocked until every invoice has a decision.

## Run it

Needs Node 22.13 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

**Tests:** `npm test` runs the Vitest suite. It covers the matching rules, GSTIN checksum, dates, ITC totals, report and storage, and checks every case in the [sample files](public/samples).

**Deploy to Vercel:**

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected Next.js settings. No environment variables are needed.
4. Deploy, then add the link at the top of this file.

## Limitations

- Decisions and the audit log are saved in one browser (localStorage). They are not shared or backed up, so export the report.
- GSTR-2B is a simplified CSV, not the JSON file from the GST portal.
- There are no logins. The reviewer's name is typed in, not verified.
- It has been tested with made-up sample data only.

## Future scope

- Client mobile app for sending bills to the CA (shown as a concept on the How it works page, not built)
- GSP API for live GSTR-2B
- Shared audit log database
- Multi-client dashboard for CA firms
- Learning from reviewer decisions

## How AI was used

- [prompts.md](prompts.md): the main prompts
- [ai-mistakes.md](ai-mistakes.md): what the AI got wrong, how it was caught and the fix
