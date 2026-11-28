# Study Flow

**Your Academic Life. Finally in Sync.**

Study Flow is a local-first student companion that connects learning materials, self-reported attendance, quizzes, planning and progress insights. It runs entirely in the browser: no backend, no accounts, no API keys.

## Problem and solution

Students juggle slides, attendance limits, deadlines and revision across separate tools, and nothing connects them. Study Flow keeps them in one workspace and a rule-based **Student Intelligence Engine** links them, for example flagging an upcoming exam in a subject where quizzes show repeated mistakes.

## Features

| Area | What it does |
|---|---|
| Landing page | Public first page with Get Started, Explore Demo and My Workspace entry |
| Demo workspace | Preloaded sample data, clearly labelled **DEMO DATA**, with reset and exit |
| Personal workspace | Your own records, saved in localStorage, fully separate from demo data |
| My Materials | Upload PDF or PPTX (max 10 MB); real text extraction; **OCR fallback for scanned PDFs** (first 20 pages); duplicate and error handling; delete. Demo mode also offers a labelled sample text |
| Smart Notes | Sectioned notes and key concepts from extracted text (extractive, rule-based) |
| Study Assistant | Answers are sentences retrieved from your materials with source and chunk; says so when not found |
| Flashcards | Definition and fill-in-the-blank cards, with known/learning review status |
| Smart Quizzes | Multiple-choice questions from your material; attempts saved; weak concepts tracked |
| Self Attendance | Subjects, attended/missed records, edit/delete, per-subject targets, classes needed to reach target, **bunk budget**, duplicate prevention. Labelled **SELF-REPORTED** |
| Academic Planner | Assignments, exams, study and revision tasks with priority, due dates, completion and in-app reminders |
| Progress Analytics | Recharts charts for attendance vs target, quiz trend, weak concepts |
| Intelligence Engine | Recommendations with visible evidence, plus a **Flow Score** (0-100) blending attendance, quizzes, tasks and consistency, with missing signals excluded |
| Backup | JSON export/import per workspace |

### Attendance formula
`attendance % = attended / total x 100`. Classes needed: `ceil((target x total - 100 x attended) / (100 - target))`. Example: 17 of 25 (68%) with a 75% target needs 7 consecutive classes. Zero classes shows "No classes" and is never treated as 0%.

## Honest scope

- There is **no LLM**. Notes, flashcards, quizzes and answers come from keyword statistics and sentence heuristics over your text. Output quality depends on how well-written the document is.
- Quizzes are fill-in-the-term questions; distractors are other concepts from the same document.
- The assistant retrieves sentences; it does not reason or synthesize. Follow-ups reuse the previous question's terms only for very short questions.
- Scanned or image-only PDFs are read with in-browser OCR (Tesseract.js, English). OCR downloads its language data on first use, so it needs an internet connection, is slow on large files, and is limited to the first 20 pages. Accuracy depends on scan quality.
- Image-only PPTX decks cannot be read; export them as PDF and upload that.
- Legacy `.ppt` is not supported (save as `.pptx`).
- Attendance is self-reported and not official college data.
- Sign-in is not implemented, on purpose: there is no secure authentication backend, so the app does not pretend to have one. The nav button is "My Workspace".

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS 3, Recharts, Lucide React, PDF.js (`pdfjs-dist`), JSZip, Tesseract.js (OCR fallback), browser localStorage.

## Run it

Requires Node.js 18 or newer.

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and production build
npm test           # attendance, engine and render smoke tests
```

Fonts load from Google Fonts; offline, system fonts are used instead.

## Demo flow

1. Open the landing page and click **Explore Demo**.
2. Open **Attendance** and review subject percentages, targets and projections.
3. Open **My Materials** and upload a PDF or PPTX (or click **Add demo sample text**).
4. Open **AI Learning Studio** for notes, then **Smart Quizzes** to generate and submit a quiz.
5. Check weak concepts in Smart Quizzes and recommendations in **Overview**.
6. Use **Switch to my workspace** and add your own records.

## Storage, privacy, backup

Everything is stored in this browser's localStorage under `studyflow:demo` and `studyflow:personal`. Nothing is sent to a server. Data is browser-specific, not synced, and lost if site data is cleared. Extracted text counts toward the ~5 MB browser quota; the app shows an error if storage fails. Use Settings > Export JSON for backups.

## Project structure

```
Study-Flow/
├── frontend/src/{components,layouts,pages,hooks,services,utils,types}
├── frontend/src/features/{dashboard,learning,attendance,quizzes,planner,analytics}
├── docs/ARCHITECTURE.md, docs/FEATURES.md
├── agent.md
└── README.md, LICENSE, .gitignore
```

## Testing status

Verified in the build environment:
- `npm run build` (type-check and bundle) and `npm test`.
- Attendance math, including the 17/25 to 75% example, zero classes and impossible targets.
- Notes, flashcards, quiz generation (including a check that the answer never appears in the question), assistant retrieval and the intelligence engine, on sample text and the demo data.
- Server-side render of every dashboard screen in demo, empty personal and demo-with-material states, including a check that the DEMO DATA banner never appears in the personal workspace.
- PDF.js text extraction on a generated text PDF (extracts correctly) and an image-only PDF (returns no text, which is what triggers OCR).

**Not verified in a real browser:** clicking through the UI, responsive layout, console errors, the OCR run itself (it needs a browser and a network download), PPTX upload, saving between sessions, and JSON import/export. Please run through the demo flow above before presenting and report anything broken.

## Future scope

Optional cloud sync and real authentication (e.g. Supabase), an optional in-browser LLM for richer generation, OCR for scanned files, and a stronger retrieval layer. Services are separated in `frontend/src/services` to make these swaps local.

## License

MIT
