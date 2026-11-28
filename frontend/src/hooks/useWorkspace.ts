import { useCallback, useEffect, useState } from 'react';
import type { Mode, Workspace } from '../types';
import { emptyWs, getMode, load, save, setModeKey } from '../services/storage';
import { demoData } from '../services/demo';

export function useWorkspace() {
  const [mode, setMode] = useState<Mode | null>(getMode);
  const [ws, setWs] = useState<Workspace>(() => { const m = getMode(); return m ? load(m) : emptyWs(); });
  const [storageError, setErr] = useState<string | null>(null);
  useEffect(() => { if (mode) setErr(save(mode, ws)); }, [ws, mode]);
  const enter = useCallback((m: Mode) => { setModeKey(m); setWs(load(m)); setMode(m); }, []);
  const exit = useCallback(() => { setModeKey(null); setMode(null); }, []);
  const update = useCallback((fn: (w: Workspace) => Workspace) => setWs(fn), []);
  const replace = useCallback((w: Workspace) => setWs(w), []);
  const resetDemo = useCallback(() => setWs(demoData()), []);
  return { mode, ws, enter, exit, update, replace, resetDemo, storageError };
}
export type Ctx = ReturnType<typeof useWorkspace>;
