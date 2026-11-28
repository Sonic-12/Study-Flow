# agent.md

Last updated by: Claude, session 2026-11-28 (second pass)

## Completed
- Frontend-only MVP: landing, demo/personal workspaces, attendance, materials, studio, quizzes, planner, analytics, settings, intelligence engine
- Verified: `npm run build`, `npm test` (attendance, engine, render smoke tests, no answer leakage)
- Second pass: OCR fallback for scanned PDFs (tesseract.js 5.1.1 added at user request), demo sample text, mobile sidebar default, extraction code-split

## In Progress
- None

## Pending
- Browser verification of UI, OCR run, PPTX upload, persistence, import/export, responsive layout

## Issues
- Bundle is about 1 MB (PDF.js); no code-splitting yet
- Legacy .ppt unsupported; OCR needs internet on first use and reads only the first 20 pages

## Decisions
- No backend, no LLM, no auth by design (brief); localStorage keys `studyflow:demo`, `studyflow:personal`, `studyflow:mode`
