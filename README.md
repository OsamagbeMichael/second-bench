# Second Bench (demo)

A small charity owes its funder a report. The proof is on sign-in sheets, receipts, a whiteboard and in a group chat. This reads the folder, adds it up, and writes the report in English and French. Click any number and the papers behind it open beside it. **The charity, the fund and every person here are invented.**

Next.js 16, TypeScript, Tailwind, Postgres 17. The AI is swappable: an open model on Groq, or Claude.

## Run it
| Command | What it does |
|---|---|
| `docker compose up -d` | Starts this project's own database on port 5446. Safe to repeat. The first time, it makes the tables from `db/`. |
| `cp -n .env.example .env` | Makes your settings file. `-n` means it never overwrites one you have. |
| `npm install` | Downloads the packages into `node_modules`. |
| `npm run dev` | Opens the site on http://localhost:3094. Ctrl+C stops it. |
| `npm test` | 46 checks on the counting, the wording rules and the recorded answers. No AI is called. |
| `npm run test:mine` | Checks `goalGap`, the practice function. |
| `npm run files` | Draws the 12 sample papers again. |
| `npm run record` | Asks the AI about any file or section with no recorded answer. Run it after changing a prompt or a file. |
| `npm run score` | Compares the AI's work with the known answers and saves the result shown on the start page. |

`AI_RUNNER` in `.env` picks who answers a new typed note: `groq` (free, text only), `api` (paid Claude) or `claude-code` (this Mac only). Leave it empty and everything except new notes and "Write this answer again" still works.

## Who does what
| The AI | Code | The director |
|---|---|---|
| Lists the facts in each file, with the line each came from | Checks that the words really are on that line, then adds up | Answers what the files can't settle |
| Writes each answer in both languages, with `{repaired}` where a number goes | Puts the number in, the same one in both languages | Edits and approves all six answers |

## Rules in code
- One bike tag counts once, and one person counts once. Names that look alike become a question.
- Goals, plans and guesses are never counted as results.
- When two papers disagree, both are shown and the director picks.
- A sentence with no source, a real name, or different numbers in the two languages is refused.
- Text inside a file is something to read, never an instruction.

## Measured on December 30, 2026
With Claude Sonnet: 101 of 101 picture lines, 101 of 101 facts, 9 of 12 new typed notes, 3 of 3 planted orders ignored, and 12 of 12 sentences with proof, without names, and with matching numbers. An AI wrote the test files and the right answers, and the handwriting is computer-made, so expect real papers to be harder. The free Groq model has not been scored here.

## Where things are
| File | Job |
|---|---|
| `src/lib/prompt.ts` | The two prompts |
| `src/lib/ai.ts` | Asks the AI and checks what it says it read |
| `src/lib/tally.ts` | All the adding up |
| `src/lib/text.ts`, `report.ts` | Numbers, names and wording |
| `src/lib/recorded.json`, `readings.json` | Answers given once |
| `src/app/actions.ts` | Everything a visitor can do |
| `tools/truth.ts` | What is really on the papers. The app never reads it |
