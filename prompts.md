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

## 3. Tax head rule (25 Dec 2026)

> Add a rule: if total tax matches but the tax heads differ (IGST vs CGST+SGST), mark Needs review with reason
> "Tax head differs: IGST ₹X in 2B vs CGST+SGST ₹Y in books — check place of supply". Add a test and a sample row for it.

Result: rule in `src/lib/match.ts`, sample invoice SE/0466, and the two heads shown side by side in the review queue.

## 4. How it works page and clearer guidance (25 Dec 2026)

> Use the taste skill for layout and typography. Use the hairline skill for the step visuals in the How it works section:
> each step's panel animates only to show the idea of that step. Keep the hero diagram static. Respect
> prefers-reduced-motion. Use the real counts from the sample data in step 04. Also work on UX, so what the user has to
> look for and do is obvious.

(Shortened.) Result: the page at `/` with five step panels, plus a "Next" bar, "What to do" advice on every doubtful
invoice, button meanings and "Done" markers in the tool. Counts come from running the matching at build time.

## 5. Font, colour and rounded shapes (25 Dec 2026)

> Use some good font like Inter. You can introduce some colour so the site doesn't look too bland and it is easier to
> understand the division between sections, and then rounded corners and fully rounded buttons.

Result: Inter, a brand blue, tinted section bands, status pills, rounded panels and pill buttons. The UI rules in CLAUDE.md were updated to match.

## 6. Hero redesign (25 Dec 2026)

> Use this (the hero from notion.com, via 21st.dev) as reference for the hero section design. Keep the white background
> but add some texture, like dots with low opacity, so it doesn't look empty.

Result: centred headline with a word pill, two buttons and a preview of the real review screen. Only the layout idea was
borrowed: no Notion code, logos, illustrations or text.

## 7. Looping step panels (25 Dec 2026)

> Instead of the replay button, can we loop them with 1-2 sec cooldown after they loaded.

Result: each panel loops while on screen and rests 2 seconds on the finished drawing. One "Pause animations" button covers all five.

## 8. One design language across both pages (25 Dec 2026)

> The page is not consistent when we switch to the demo. Use the same design language, like the dotted background and the
> same top nav bar. Blue is not looking good: use a different colour, maybe dark green, with some black/grey in normal
> places. Do not force green font colour everywhere.

Result: shared nav and dots on both pages, dark green for main buttons and accents, near-black and grey for the rest.

## 9. Client app concept section (25 Dec 2026)

> Add one section to the How it works page showing the future client app as a concept: clients send bills to their CA from
> their phone, so data arrives on time and in one format. It must read clearly as NOT BUILT. Text and four clickable rows on
> the left, a phone mockup with four screens (capture, check, this month, sent) on the right. Advances every 4s, pauses on
> hover or focus, works as a tablist, and shows four still phones under reduced motion.

(Shortened from a detailed spec.) Result: `src/app/_components/future-scope/`, with all copy in `src/content/future-scope.ts`.

## 10. README for reviewers (25 Dec 2026)

> Write README.md for reviewers, skimmable, with short sections: what it is, the problem from research, approach, matching
> rules, design decisions, how to run and deploy, limitations, future scope, and links to prompts.md and ai-mistakes.md.
> Then run tests and the build, check / and /app for console errors, list anything that could break on Vercel, and commit.

Result: README.md. Also checked with a clean clone, `npm ci` and a fresh build.
