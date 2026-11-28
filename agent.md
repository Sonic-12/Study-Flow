# agent.md

Last updated by: Claude, session 2026-11-28 (second pass)

## Completed
- Frontend-only MVP: landing, demo/personal workspaces, attendance, materials, studio, quizzes, planner, analytics, settings, intelligence engine
- Verified: `npm run build`, `npm test` (attendance, engine, render smoke tests, no answer leakage)
- Second pass: OCR fallback for scanned PDFs (tesseract.js 5.1.1 added at user request), demo sample text, mobile sidebar default, extraction code-split

- Third pass: dependency cleanup. vite 6.4.6, tsx 4.23.15, postcss 8.5.34, plugin-react 4.7.0, recharts 3.8.1; `canvas` (optional PDF.js dependency, unused in browser) overridden to an empty package; `npm audit` reports 0 vulnerabilities; `.npmrc` hides funding and warning noise

- Fourth pass (2026-11-28): Learning Studio. New Document tab (pdf.js viewer with underline/highlight, original PDFs kept in IndexedDB via `services/files.ts`, editable study text that rebuilds notes). Study Assistant rewritten (short terms like DLD, greetings, acronym expansion, summary, follow-up chips). Flashcards are a full flip-card grid (`Flashcards.tsx`). Smart Notes built by `studyGuide()`. PDF extraction keeps line breaks.

## In Progress
- None

## Pending
- Browser verification of UI, OCR run, PPTX upload, persistence, import/export, responsive layout

## Issues
- Bundle is about 1 MB (PDF.js); no code-splitting yet
- Legacy .ppt unsupported; OCR needs internet on first use and reads only the first 20 pages

## Decisions
- No backend, no LLM, no auth by design (brief); localStorage keys `studyflow:demo`, `studyflow:personal`, `studyflow:mode`
