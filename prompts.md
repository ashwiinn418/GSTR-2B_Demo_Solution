# Main prompts

## 1. Project setup and matching logic (25 Dec 2026)

> Read CLAUDE.md. Set up the Next.js + TypeScript + Tailwind project in this folder with PapaParse and Vitest.
> Then build only the logic (no UI yet) in src/lib/:
> - parsing + cleaning (dates, amounts, cleanNo), GSTIN validation with checksum
> - the matching passes, flags, reasons and suggested actions exactly as in CLAUDE.md
>
> Create sample CSVs in public/samples/ (about 25 invoices, all GSTINs with valid checksums) covering:
> 15 clean matches, 2 numbers written differently (INV/24/001 vs INV24001), 1 wrong tax amount, 1 wrong date,
> 2 missing in 2B, 1 missing in books, 1 possible blocked credit, 1 duplicate in books,
> and a trap: books INV/24/001 ₹9,000 tax vs 2B INV/2/4001 ₹1,800 tax (must NOT be high confidence).
> Write Vitest tests for every case above plus GSTIN checksum (valid + invalid) and date parsing (05-11-2026 = 5 Nov).
> Run the tests and fix until all pass. Show me the test results.

Result: `src/lib/` logic, two sample CSVs, 87 passing tests, clean lint and build.

## 2. The tool at /app (25 Dec 2026)

> Read CLAUDE.md. Use the taste skill for all UI decisions. Use the hairline skill only for motion that explains a
> change of state. No decorative animation in the tool. Respect prefers-reduced-motion.
> Build the tool at /app (leave "/" empty for now). Use the logic in src/lib, don't change matching rules without asking me.
> Flow on one page: upload, summary, bulk approve after 5 random spot-checks, review queue with required notes,
> audit log and sign-off with CSV export. localStorage in try/catch, survives refresh, "Reset demo".
> White background, near-black text, one grey for borders, status colours only where meaningful, plain tables.

(Shortened.) Result: `src/app/app/`, plus `review.ts`, `report.ts` and `storage.ts` in `src/lib/`. 120 passing tests. Matching rules unchanged.

Decision made along the way: `INV/24/001` vs `INV24001` stays high confidence when everything else matches.
