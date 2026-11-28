import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
import { MAX_MB } from './limits';
export { MAX_MB };
const MAX_CHARS = 150000;
const MIN_CHARS = 40;
const OCR_PAGE_LIMIT = 20;
export type Progress = (message: string) => void;

async function loadPdf(file: File) {
  return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
}

/** Rebuilds readable lines from PDF text items; wrapped lines of one sentence are joined back together. */
function joinLines(lines: string[]): string {
  const out: string[] = [];
  for (const raw of lines) {
    const l = raw.replace(/[ \t]+/g, ' ').trim(); if (!l) continue;
    const prev = out[out.length - 1];
    if (prev && !/[.!?:;]$/.test(prev) && /^[a-z]/.test(l)) out[out.length - 1] = prev.endsWith('-') ? prev.slice(0, -1) + l : prev + ' ' + l;
    else out.push(l);
  }
  return out.join('\n');
}

async function fromPdf(file: File): Promise<string> {
  const doc = await loadPdf(file);
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    const lines: string[] = []; let cur = ''; let lastY: number | null = null;
    for (const it of content.items) {
      if (!('str' in it)) continue;
      const y = it.transform[5] as number;
      if (lastY !== null && Math.abs(y - lastY) > 2 && cur) { lines.push(cur); cur = ''; }
      cur += (cur && !cur.endsWith(' ') && !it.str.startsWith(' ') ? ' ' : '') + it.str; lastY = y;
      if (it.hasEOL) { lines.push(cur); cur = ''; lastY = null; }
    }
    if (cur) lines.push(cur);
    pages.push(joinLines(lines));
  }
  return pages.join('\n\n');
}

/** OCR fallback for scanned PDFs. Language data is downloaded on first use, so it needs an internet connection. */
async function ocrPdf(file: File, progress: Progress): Promise<string> {
  const doc = await loadPdf(file);
  const total = Math.min(doc.numPages, OCR_PAGE_LIMIT);
  progress('Loading OCR engine (first use downloads language data)...');
  const tess = await import('tesseract.js');
  const createWorker = tess.createWorker ?? (tess as any).default?.createWorker;
  const worker = await createWorker('eng');
  const pages: string[] = [];
  try {
    for (let i = 1; i <= total; i++) {
      progress(`Reading scanned page ${i} of ${total}${doc.numPages > total ? ` (first ${total} pages only)` : ''}...`);
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
      pages.push((await worker.recognize(canvas)).data.text);
      canvas.width = canvas.height = 0;
    }
  } finally { await worker.terminate(); }
  return pages.join('\n\n');
}

async function fromPptx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => parseInt(a.replace(/\D/g, '')) - parseInt(b.replace(/\D/g, '')));
  if (!names.length) throw new Error('No slides found in this PPTX file.');
  const slides: string[] = [];
  for (const n of names) {
    const xml = new DOMParser().parseFromString(await zip.files[n].async('string'), 'application/xml');
    const paras = Array.from(xml.getElementsByTagName('a:p')).map(p => Array.from(p.getElementsByTagName('a:t')).map(t => t.textContent ?? '').join('').trim()).filter(Boolean);
    slides.push(paras.map(p => (/[.!?:]$/.test(p) ? p : p + '.')).join(' '));
  }
  return slides.join('\n\n');
}

const clean = (t: string) => t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

export async function extractText(file: File, progress: Progress = () => {}): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`File is larger than ${MAX_MB} MB.`);
  if (ext === 'ppt') throw new Error('Legacy .ppt files are not supported. Save the file as .pptx and upload again.');
  if (ext !== 'pdf' && ext !== 'pptx') throw new Error('Only PDF and PPTX files are supported.');
  let text = '';
  try { text = clean(ext === 'pdf' ? await fromPdf(file) : await fromPptx(file)); }
  catch (e) { throw new Error(e instanceof Error && e.message.startsWith('No slides') ? e.message : 'The file could not be read. It may be corrupted or password-protected.'); }
  if (text.length < MIN_CHARS && ext === 'pdf') {
    progress('No selectable text found. Trying OCR...');
    try { text = clean(await ocrPdf(file, progress)); }
    catch { throw new Error('This PDF has no selectable text and OCR could not run. OCR needs an internet connection on first use to download language data. Check your connection and try again.'); }
  }
  if (text.length < MIN_CHARS) throw new Error(ext === 'pdf' ? 'No readable text found, even after OCR. The scan may be too blurry or contain only images or handwriting.' : 'No text found. The slides contain only images, which PPTX extraction cannot read. Export the deck as PDF and upload that instead.');
  return text.slice(0, MAX_CHARS);
}
