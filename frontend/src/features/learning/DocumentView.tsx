import { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import 'pdfjs-dist/web/pdf_viewer.css';
import { FileUp, Highlighter, MousePointer2, Trash2, Underline, ZoomIn, ZoomOut } from 'lucide-react';
import type { Highlight, Material } from '../../types';
import { Alert, Empty, Spinner } from '../../components/ui';
import { getFile, saveFile } from '../../services/files';
import { rebuildMaterial } from '../../services/study';
import { uid } from '../../utils/dates';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
type Tool = 'underline' | 'highlight' | 'off';
type Doc = Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
const MIN_CHARS = 40;

function PdfPage({ doc, num, width, marks }: { doc: Doc; num: number; width: number; marks: Highlight[] }) {
  const wrap = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), layer = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(1.3); const [vis, setVis] = useState(false);
  useEffect(() => { let on = true; doc.getPage(num).then(p => { const v = p.getViewport({ scale: 1 }); if (on) setRatio(v.height / v.width); }); return () => { on = false; }; }, [doc, num]);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVis(true), { rootMargin: '700px' }); io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!vis) return; let stop = false; let task: { cancel: () => void; promise: Promise<unknown> } | undefined; let tl: { cancel: () => void } | undefined;
    (async () => {
      const page = await doc.getPage(num); const vp = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width }); const dpr = window.devicePixelRatio || 1;
      const c = canvas.current!; c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr); c.style.width = `${vp.width}px`; c.style.height = `${vp.height}px`;
      task = page.render({ canvasContext: c.getContext('2d')!, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined }); await task.promise;
      if (stop) return;
      const l = layer.current!; l.replaceChildren(); l.style.setProperty('--scale-factor', String(vp.scale));
      const t = new pdfjs.TextLayer({ textContentSource: await page.getTextContent(), container: l, viewport: vp }); tl = t; await t.render();
    })().catch(() => { /* cancelled render */ });
    return () => { stop = true; task?.cancel(); tl?.cancel(); };
  }, [vis, doc, num, width]);
  return (
    <div ref={wrap} data-page={num} className="relative mx-auto mb-4 overflow-hidden bg-white shadow-md" style={{ width, height: width * ratio }}>
      <canvas ref={canvas} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0">{marks.flatMap(h => h.rects.map((r, i) => (
        <div key={h.id + i} className="absolute" style={{ left: `${r[0] * 100}%`, top: `${r[1] * 100}%`, width: `${r[2] * 100}%`, height: `${r[3] * 100}%`, ...(h.kind === 'highlight' ? { background: 'rgba(250,204,21,.45)', mixBlendMode: 'multiply' } : { borderBottom: '2px solid #D6455D' }) }} />)))}</div>
      <div ref={layer} className="textLayer" />
    </div>
  );
}

function PdfViewer({ m, blob, patch }: { m: Material; blob: Blob; patch: (f: (m: Material) => Material) => void }) {
  const [doc, setDoc] = useState<Doc | null>(null); const [err, setErr] = useState('');
  const [tool, setTool] = useState<Tool>('underline'); const [zoom, setZoom] = useState(1); const [avail, setAvail] = useState(800);
  const scroller = useRef<HTMLDivElement>(null); const marks = m.highlights ?? [];
  useEffect(() => {
    let dead = false; let d: Doc | null = null; setDoc(null); setErr('');
    blob.arrayBuffer().then(b => pdfjs.getDocument({ data: new Uint8Array(b) }).promise).then(x => { d = x; if (dead) x.destroy(); else setDoc(x); }).catch(() => setErr('This PDF could not be opened.'));
    return () => { dead = true; d?.destroy(); };
  }, [blob]);
  useEffect(() => {
    const el = scroller.current; if (!el) return; const ro = new ResizeObserver(() => setAvail(Math.max(280, el.clientWidth - 32))); ro.observe(el); setAvail(Math.max(280, el.clientWidth - 32)); return () => ro.disconnect();
  }, []);
  const width = Math.round(Math.min(avail, 900) * zoom);
  const capture = () => {
    if (tool === 'off') return;
    const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const pages = [...(scroller.current?.querySelectorAll<HTMLElement>('[data-page]') ?? [])];
    const by = new Map<number, number[][]>();
    for (const r of Array.from(sel.getRangeAt(0).getClientRects())) {
      if (r.width < 2 || r.height < 4) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const pg = pages.find(p => { const b = p.getBoundingClientRect(); return cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom; });
      if (!pg) continue; const b = pg.getBoundingClientRect();
      if (r.width > b.width * 0.98 && r.height > b.height * 0.5) continue;
      const n = Number(pg.dataset.page); const rect = [(r.left - b.left) / b.width, (r.top - b.top) / b.height, r.width / b.width, r.height / b.height];
      by.set(n, [...(by.get(n) ?? []), rect]);
    }
    const text = sel.toString().replace(/\s+/g, ' ').trim(); if (!by.size || !text) return;
    const group = uid(); const made: Highlight[] = [];
    [...by].sort((a, b) => a[0] - b[0]).forEach(([page, list], i) => {
      const t = 0.004; // drop rects fully contained in another (element + text-node duplicates)
      const rects = list.filter((a, x) => !list.some((b, y) => y !== x && a[0] >= b[0] - t && a[1] >= b[1] - t && a[0] + a[2] <= b[0] + b[2] + t && a[1] + a[3] <= b[1] + b[3] + t && (b[2] * b[3] > a[2] * a[3] || y < x)));
      made.push({ id: uid(), group, page, kind: tool, rects, text: i === 0 ? text : '' });
    });
    patch(x => ({ ...x, highlights: [...(x.highlights ?? []), ...made] })); sel.removeAllRanges();
  };
  const remove = (group: string) => patch(x => ({ ...x, highlights: (x.highlights ?? []).filter(h => h.group !== group) }));
  const list = marks.filter(h => h.text);
  if (err) return <Alert kind="error">{err}</Alert>;
  const tools: [Tool, string, JSX.Element][] = [['underline', 'Underline', <Underline className="h-4 w-4" />], ['highlight', 'Highlight', <Highlighter className="h-4 w-4" />], ['off', 'Select only', <MousePointer2 className="h-4 w-4" />]];
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {tools.map(([t, label, icon]) => <button key={t} aria-pressed={tool === t} className={`${tool === t ? 'btn-primary' : 'btn-ghost'} !px-3 !py-1.5`} onClick={() => setTool(t)}>{icon}{label}</button>)}
          <span className="ml-auto flex items-center gap-1">
            <button aria-label="Zoom out" className="btn-ghost !px-2 !py-1.5" onClick={() => setZoom(z => Math.max(0.6, +(z - 0.2).toFixed(1)))}><ZoomOut className="h-4 w-4" /></button>
            <span className="w-12 text-center text-xs text-slate-500">{Math.round(zoom * 100)}%</span>
            <button aria-label="Zoom in" className="btn-ghost !px-2 !py-1.5" onClick={() => setZoom(z => Math.min(2, +(z + 0.2).toFixed(1)))}><ZoomIn className="h-4 w-4" /></button>
          </span>
        </div>
        <p className="mb-2 text-xs text-slate-500">{tool === 'off' ? 'Select text to copy it.' : `Select text in the PDF and it is ${tool === 'underline' ? 'underlined' : 'highlighted'} automatically.`}</p>
        <div ref={scroller} className="max-h-[75vh] overflow-auto rounded-xl border border-line bg-slate-100 p-4" onMouseUp={capture} onTouchEnd={capture}>
          {!doc ? <Spinner text="Opening PDF..." /> : Array.from({ length: doc.numPages }, (_, i) => <PdfPage key={i + 1} doc={doc} num={i + 1} width={width} marks={marks.filter(h => h.page === i + 1)} />)}
        </div>
      </div>
      <aside className="card h-fit">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Your marks ({list.length})</h2>{list.length > 0 && <button className="text-xs font-semibold text-rose hover:underline" onClick={() => confirm('Remove all underlines and highlights?') && patch(x => ({ ...x, highlights: [] }))}>Clear all</button>}</div>
        {list.length === 0 ? <p className="text-sm text-slate-500">Nothing marked yet. Marked text also appears in Smart Notes.</p> :
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto">{list.map(h => <li key={h.group} className="flex items-start gap-2 rounded-lg bg-paper p-2 text-sm">
            <span className={`mt-1 h-3 w-3 shrink-0 rounded-sm ${h.kind === 'highlight' ? 'bg-yellow-300' : 'border-b-2 border-rose bg-white'}`} />
            <span className="min-w-0 flex-1"><span className="block text-xs text-slate-500">Page {h.page}</span><span className="line-clamp-3 break-words">{h.text}</span></span>
            <button className="text-slate-400 hover:text-rose" aria-label="Remove mark" onClick={() => remove(h.group)}><Trash2 className="h-4 w-4" /></button></li>)}</ul>}
      </aside>
    </div>
  );
}

export default function DocumentView({ m, patch }: { m: Material; patch: (f: (m: Material) => Material) => void }) {
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined); const [view, setView] = useState<'pdf' | 'text'>('pdf');
  const [draft, setDraft] = useState(m.text); const [msg, setMsg] = useState<{ k: 'error' | 'ok'; t: string } | null>(null); const [busy, setBusy] = useState('');
  const ref = useRef<HTMLInputElement>(null); const isPdf = /\.pdf$/i.test(m.name);
  useEffect(() => { setBlob(undefined); getFile(m.id).then(b => setBlob(b ?? null)).catch(() => setBlob(null)); setDraft(m.text); setMsg(null); }, [m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = draft !== m.text; const stats = useMemo(() => `${draft.length.toLocaleString()} characters`, [draft]);
  const attach = async (f?: File) => {
    if (!f) return; if (!/\.pdf$/i.test(f.name)) return setMsg({ k: 'error', t: 'Please choose a PDF file.' });
    try { await saveFile(m.id, f); setBlob(f); setMsg({ k: 'ok', t: 'PDF attached. You can now underline and highlight it.' }); } catch { setMsg({ k: 'error', t: 'Browser storage is blocked or full, so the PDF could not be kept.' }); }
    if (ref.current) ref.current.value = '';
  };
  const reread = async () => {
    if (!blob) return; setBusy('Reading text from the PDF...'); setMsg(null);
    try { const { extractText } = await import('../../services/extract'); setDraft(await extractText(new File([blob], m.name, { type: 'application/pdf' }), setBusy)); setMsg({ k: 'ok', t: 'Text re-read from the PDF with better line handling. Press Save to use it.' }); }
    catch (e) { setMsg({ k: 'error', t: e instanceof Error ? e.message : 'Could not read the PDF.' }); } finally { setBusy(''); }
  };
  const save = () => {
    if (draft.trim().length < MIN_CHARS) return setMsg({ k: 'error', t: `Study material needs at least ${MIN_CHARS} characters.` });
    patch(x => rebuildMaterial(x, draft.trim())); setMsg({ k: 'ok', t: 'Saved. Smart Notes and the Study Assistant now use your edited text. Press Generate in Flashcards to add cards from it.' });
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className={view === 'pdf' ? 'btn-primary' : 'btn-ghost'} onClick={() => setView('pdf')}>Open PDF</button>
        <button className={view === 'text' ? 'btn-primary' : 'btn-ghost'} onClick={() => setView('text')}>Edit study text</button>
        <input ref={ref} type="file" accept=".pdf" className="hidden" onChange={e => attach(e.target.files?.[0])} />
        {isPdf && blob && <button className="btn-ghost ml-auto" onClick={() => ref.current?.click()}><FileUp className="h-4 w-4" />Replace PDF</button>}
      </div>
      {msg && <div className="mb-3"><Alert kind={msg.k}>{msg.t}</Alert></div>}
      {view === 'pdf' && (blob === undefined ? <Spinner text="Loading..." /> : blob ? <PdfViewer m={m} blob={blob} patch={patch} /> :
        <div><Empty icon={<FileUp />} title={isPdf ? 'Original PDF not stored yet' : 'Slides cannot be previewed'} hint={isPdf ? 'New uploads keep their PDF automatically. Attach the original file of this material to open and mark it here.' : 'Only PDFs can be opened here. Use Edit study text to change this material.'} />
          {isPdf && <button className="btn-primary mt-4" onClick={() => ref.current?.click()}><FileUp className="h-4 w-4" />Attach original PDF</button>}</div>)}
      {view === 'text' && <div className="card">
        <p className="mb-2 text-sm text-slate-600">This is the text Smart Notes, the Study Assistant and quizzes read. Fix extraction mistakes or add your own notes, then save.</p>
        <textarea aria-label="Study material text" className="input min-h-[50vh] font-mono text-xs leading-relaxed" value={draft} onChange={e => setDraft(e.target.value)} />
        <div className="mt-3 flex flex-wrap items-center gap-2"><button className="btn-primary" disabled={!dirty} onClick={save}>Save changes</button>
          <button className="btn-ghost" disabled={!dirty} onClick={() => setDraft(m.text)}>Discard</button>
          {blob && <button className="btn-ghost" disabled={!!busy} onClick={reread}>Re-read from PDF</button>}
          <span className="ml-auto text-xs text-slate-500">{busy || stats}</span></div>
      </div>}
    </div>
  );
}
