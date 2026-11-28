import { useRef, useState } from 'react';
import type { Ctx } from '../../hooks/useWorkspace';
import { Alert, Head } from '../../components/ui';
import { emptyWs, exportJson, parseImport } from '../../services/storage';

export default function Settings({ ctx }: { ctx: Ctx }) {
  const { mode, ws, replace, resetDemo } = ctx; const ref = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState<{ k: 'error' | 'ok'; t: string } | null>(null);
  const onImport = async (f?: File) => {
    if (!f) return;
    try { const w = parseImport(await f.text()); if (!confirm('Replace the current workspace with this backup?')) return; replace(w); setMsg({ k: 'ok', t: 'Backup imported.' }); }
    catch (e) { setMsg({ k: 'error', t: e instanceof Error ? e.message : 'Import failed.' }); }
    if (ref.current) ref.current.value = '';
  };
  return (
    <div className="max-w-2xl"><Head title="Settings" sub={mode === 'demo' ? 'Explore Demo workspace (DEMO DATA)' : 'My Personal Workspace'} />
      {msg && <div className="mb-4"><Alert kind={msg.k}>{msg.t}</Alert></div>}
      <div className="card mb-4"><h2 className="mb-2 font-semibold">Backup</h2><p className="mb-3 text-sm text-slate-600">Export this workspace to a JSON file or restore from one. Demo and personal data are backed up separately.</p>
        <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={() => exportJson(ws, mode!)}>Export JSON</button><button className="btn-ghost" onClick={() => ref.current?.click()}>Import JSON</button><input ref={ref} type="file" accept="application/json,.json" className="hidden" onChange={e => onImport(e.target.files?.[0])} /></div></div>
      <div className="card mb-4"><h2 className="mb-2 font-semibold">{mode === 'demo' ? 'Reset demo' : 'Clear workspace'}</h2>
        {mode === 'demo' ? <button className="btn-ghost" onClick={() => confirm('Restore the original demo data?') && resetDemo()}>Reset demo data</button> : <button className="btn-danger border border-rose/30" onClick={() => confirm('Delete ALL records in your personal workspace? Export a backup first.') && replace(emptyWs())}>Delete all my data</button>}</div>
      <div className="card text-sm text-slate-600"><h2 className="mb-2 font-semibold text-ink">Storage notice</h2><p>Data lives in this browser's localStorage. It is not synced to any server, does not follow you to another browser or device, and is lost if you clear site data. Export backups regularly. Attendance is self-reported and not official.</p></div>
    </div>
  );
}
