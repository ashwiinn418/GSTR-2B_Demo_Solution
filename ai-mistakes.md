# What the AI got wrong

| # | Mistake | How it was caught | Fix |
|---|---------|-------------------|-----|
| 1 | Invoice number cleaning also removed commas. The AI read the comma in "remove spaces / - . _ , strip leading zeros" as a character to strip. | The AI re-read the code against CLAUDE.md, before any tests ran | Removed the comma from the pattern in `src/lib/clean.ts` |
| 2 | Installed Vitest beside the Node 20 type definitions from the Next.js template, which Vitest 5 does not accept. | `npm install` failed with a dependency conflict | Moved `@types/node` to version 22, matching the installed Node |
| 3 | The ITC totals sat only in the summary, so they were off-screen while decisions were being made in the queue. | Trying the flow in the browser | Pinned a progress line with the live totals to the top of the queue |
| 4 | The phone screens in the client app concept faded out and in at the same time, so two screens of text overlapped mid-change. | Slow-motion screenshots in the browser | The new screen now fades in over a solid old one |

## Where following the rules literally would have misled the reviewer

These are gaps in the written rules, not AI errors. See the comments in `src/lib/match.ts`.

- "Contains car" also matches carton, cardboard and cargo. "Car" is matched as a whole word; the other words match anywhere.
- The extra copy of a duplicate would have said "Supplier hasn't reported this invoice" although 2B has it. It now says the 2B entry is already matched to another books row.
- Two blank invoice numbers would have counted as an exact match. Blank numbers are never matched.
