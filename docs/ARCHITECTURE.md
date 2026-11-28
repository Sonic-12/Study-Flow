# Architecture

Single-page React app, no backend.

- `hooks/useWorkspace.ts`: owns the current mode (`demo` | `personal`) and workspace state; persists to localStorage on every change. Each mode has its own storage key, so data never mixes.
- `services/storage.ts`: load/save, JSON export, validated import.
- `services/demo.ts`: generates demo data relative to today so deadlines stay current.
- `services/extract.ts`: PDF (PDF.js) and PPTX (JSZip + DOMParser over slide XML) text extraction with size/type checks. Scanned PDFs fall back to Tesseract.js OCR (page images rendered by PDF.js). The extraction module is loaded on demand to keep the first page load small.
- `services/study.ts`: chunking, key concepts, notes, flashcards, quiz generation, retrieval for the assistant. All deterministic heuristics.
- `services/intelligence.ts`: weak concepts, recommendations (each with evidence), Flow Score.
- `utils/attendance.ts`: attendance percentage, classes needed, bunk budget.
- `features/*`: one folder per dashboard section; `layouts/AppLayout.tsx`: sidebar and demo banner.

Swapping in an LLM or cloud storage means replacing `study.ts` generators or `storage.ts` without touching the UI.
