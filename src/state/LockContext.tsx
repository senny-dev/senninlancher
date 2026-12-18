import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAppState } from './AppStateContext';
import type { AppState } from '../types';

interface LockValue {
  locked: boolean;
  lock: () => void;
  unlock: () => void;
}

const LockCtx = createContext<LockValue | null>(null);

export function LockProvider({ children }: { children: ReactNode }) {
  const { state } = useAppState();
  const [locked, setLocked] = useState(() => !!state.pin);
  const latest = useRef<AppState>(state);
  const hiddenAt = useRef<number | null>(null);

  useEffect(() => {
    latest.current = state;
  }, [state]);

  useEffect(() => {
    if (!state.pin) setLocked(false);
  }, [state.pin]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now();
        return;
      }
      const at = hiddenAt.current;
      hiddenAt.current = null;
      const s = latest.current;
      if (at !== null && s.pin && s.autoLock > 0 && Date.now() - at >= s.autoLock * 1000) setLocked(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const lock = useCallback(() => setLocked(true), []);
  const unlock = useCallback(() => setLocked(false), []);
  const value = useMemo(() => ({ locked, lock, unlock }), [locked, lock, unlock]);
  return <LockCtx.Provider value={value}>{children}</LockCtx.Provider>;
}

export function useLock() {
  const ctx = useContext(LockCtx);
  if (!ctx) throw new Error('LockProvider is missing');
  return ctx;
}
