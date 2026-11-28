import { useRef, useState } from 'react';
import { FileText, Trash2, Upload } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import { Alert, Empty, Head, Spinner } from '../../components/ui';
import { MAX_MB } from '../../services/limits';
import { prepareMaterial } from '../../services/study';
import { deleteFile, saveFile } from '../../services/files';
import { SAMPLE_NAME, SAMPLE_TEXT } from '../../services/sample';
import { today, uid } from '../../utils/dates';

export default function Materials({ ctx }: { ctx: Ctx }) {
  const { ws, update } = ctx;
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ k: 'error' | 'ok'; t: string } | null>(null);
  const [subj, setSubj] = useState(''); const [status, setStatus] = useState('Extracting text...');
  const onFile = async (f?: File) => {
    if (!f) return; setBusy(true); setMsg(null);
    try {
      if (ws.materials.some(m => m.name === f.name)) throw new Error('A material with this file name is already uploaded.');
      setStatus('Extracting text...');
      const { extractText } = await import('../../services/extract');
      const text = await extractText(f, setStatus);
      const m = await prepareMaterial(f.name, text, subj || null);
      if (ws.materials.some(x => x.text === text)) throw new Error('This content is already uploaded under another name.');
      update(w => ({ ...w, materials: [...w.materials, m], activity: [...w.activity, { id: uid(), date: today(), label: `Uploaded ${f.name}` }] }));
      if (/\.pdf$/i.test(f.name)) saveFile(m.id, f).catch(() => { /* viewer will offer to attach the PDF again */ });
      setMsg({ k: 'ok', t: `Extracted ${text.length.toLocaleString()} characters and generated ${m.notes.length} note sections.` });
    } catch (e) { setMsg({ k: 'error', t: e instanceof Error ? e.message : 'Upload failed.' }); }
    finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };
  const addSample = async () => {
    if (ws.materials.some(m => m.name === SAMPLE_NAME)) return setMsg({ k: 'error', t: 'The demo sample is already added.' });
    const m = await prepareMaterial(SAMPLE_NAME, SAMPLE_TEXT, 'd3');
    update(w => ({ ...w, materials: [...w.materials, m] })); setMsg({ k: 'ok', t: 'Demo sample text added. It is example text, not your own material.' });
  };
  return (
    <div>
      <Head title="My Materials" sub={`PDF or PPTX, up to ${MAX_MB} MB. Text is extracted in your browser and stored locally.`} />
      <div className="card mb-5 flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="ms">Subject (optional)</label><select id="ms" className="input" value={subj} onChange={e => setSubj(e.target.value)}><option value="">None</option>{ws.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <input ref={ref} type="file" accept=".pdf,.pptx,.ppt" className="hidden" id="up" onChange={e => onFile(e.target.files?.[0])} />
        <button className="btn-primary" disabled={busy} onClick={() => ref.current?.click()}><Upload className="h-4 w-4" />Upload file</button>
        {ctx.mode === 'demo' && <button className="btn-ghost" onClick={addSample}>Add demo sample text</button>}
        {busy && <Spinner text={status} />}
      </div>
      {msg && <div className="mb-4"><Alert kind={msg.k}>{msg.t}</Alert></div>}
      {ws.materials.length === 0 ? <Empty icon={<FileText />} title="No materials yet" hint="Upload a lecture PDF or slide deck to generate notes, flashcards and quizzes." /> :
        <div className="space-y-3">{ws.materials.map(m => <div key={m.id} className="card flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="truncate font-semibold">{m.name}</p><p className="text-xs text-slate-500">{m.text.length.toLocaleString()} characters, {m.chunks.length} chunks, {ws.subjects.find(s => s.id === m.subjectId)?.name ?? 'No subject'}</p></div>
          <button className="btn-danger" aria-label={`Delete ${m.name}`} onClick={() => confirm(`Delete ${m.name} and its flashcards?`) && (deleteFile(m.id).catch(() => {}), update(w => ({ ...w, materials: w.materials.filter(x => x.id !== m.id), cards: w.cards.filter(c => c.materialId !== m.id) })))}><Trash2 className="h-4 w-4" /></button></div>)}</div>}
    </div>
  );
}
