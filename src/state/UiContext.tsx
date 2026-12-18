import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type Kind = 'sheet' | 'app';

export const MAX_RUNNING = 6;

export interface Origin {
  x: number;
  y: number;
}

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  message: string;
  action?: ToastAction;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export interface DialogState extends ConfirmOptions {
  id: number;
}

interface UiValue {
  sheetNode: ReactNode;
  sheetOpen: boolean;
  openSheet: (node: ReactNode) => void;
  closeSheet: () => void;
  appId: string | null;
  appOpen: boolean;
  /** 今回の操作でアプリが新しく起動されたときだけ id が入る（開閉アニメーションはこのときだけ） */
  launchId: string | null;
  origin: Origin | null;
  openApp: (id: string, origin?: Origin, param?: string) => void;
  params: Record<string, string>;
  closeApp: () => void;
  running: string[];
  recentsOpen: boolean;
  openRecents: () => void;
  closeRecents: () => void;
  killApp: (id: string) => void;
  killAll: () => void;
  goBack: () => void;
  toast: Toast | null;
  notify: (message: string, action?: ToastAction) => void;
  clearToast: () => void;
  dialog: DialogState | null;
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  answer: (v: boolean) => void;
}

const UiContext = createContext<UiValue | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const stack = useRef<Kind[]>([]);
  const ignorePop = useRef(0);
  const toastTimer = useRef(0);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const [sheetNode, setSheetNode] = useState<ReactNode>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [appId, setAppId] = useState<string | null>(null);
  const [appOpen, setAppOpen] = useState(false);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [running, setRunning] = useState<string[]>([]);
  const [launchId, setLaunchId] = useState<string | null>(null);
  const runningRef = useRef<string[]>([]);
  runningRef.current = running;
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [params, setParams] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const pushEntry = useCallback((kind: Kind) => {
    stack.current.push(kind);
    try {
      history.pushState({ overlay: kind }, '');
    } catch {}
  }, []);

  const popEntry = useCallback((kind: Kind) => {
    if (stack.current.at(-1) !== kind) {
      stack.current = stack.current.filter(k => k !== kind);
      return;
    }
    stack.current.pop();
    ignorePop.current++;
    try {
      history.back();
    } catch {
      ignorePop.current--;
    }
  }, []);

  const answer = useCallback((v: boolean) => {
    const r = resolver.current;
    resolver.current = null;
    setDialog(null);
    r?.(v);
  }, []);

  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>(resolve => {
        resolver.current?.(false);
        resolver.current = resolve;
        setDialog({ ...o, id: Date.now() });
      }),
    [],
  );

  const openSheet = useCallback(
    (node: ReactNode) => {
      setSheetNode(node);
      if (!stack.current.includes('sheet')) pushEntry('sheet');
      setSheetOpen(true);
    },
    [pushEntry],
  );

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    popEntry('sheet');
  }, [popEntry]);

  const openApp = useCallback(
    (id: string, o?: Origin, param?: string) => {
      setAppId(id);
      setLaunchId(runningRef.current.includes(id) ? null : id);
      if (param !== undefined) setParams(p => ({ ...p, [id]: param }));
      setOrigin(o ?? null);
      setRunning(r => [id, ...r.filter(x => x !== id)].slice(0, MAX_RUNNING));
      if (!stack.current.includes('app')) pushEntry('app');
      setAppOpen(true);
    },
    [pushEntry],
  );

  const closeApp = useCallback(() => {
    setAppOpen(false);
    popEntry('app');
  }, [popEntry]);

  const openRecents = useCallback(() => setRecentsOpen(true), []);
  const closeRecents = useCallback(() => setRecentsOpen(false), []);

  const killApp = useCallback(
    (id: string) => {
      const next = running.filter(x => x !== id);
      setRunning(next);
      if (next.length === 0) setRecentsOpen(false);
      if (appOpen && appId === id) {
        setAppOpen(false);
        popEntry('app');
      }
    },
    [appId, appOpen, popEntry, running],
  );

  const killAll = useCallback(() => {
    setRunning([]);
    setRecentsOpen(false);
    if (appOpen) {
      setAppOpen(false);
      popEntry('app');
    }
  }, [appOpen, popEntry]);

  const goBack = useCallback(() => {
    if (dialog) {
      answer(false);
      return;
    }
    if (sheetOpen) {
      closeSheet();
      return;
    }
    if (recentsOpen) {
      setRecentsOpen(false);
      return;
    }
    if (appOpen) {
      const prev = running.find(id => id !== appId);
      if (prev) {
        openApp(prev);
        return;
      }
      closeApp();
    }
  }, [dialog, sheetOpen, recentsOpen, appOpen, running, appId, answer, closeSheet, openApp, closeApp]);

  const clearToast = useCallback(() => {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const notify = useCallback((message: string, action?: ToastAction) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, action });
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    try {
      history.pushState({ trap: true }, '');
    } catch {}

    const onPop = () => {
      if (ignorePop.current > 0) {
        ignorePop.current--;
        return;
      }
      if (resolver.current) {
        answer(false);
      } else {
        const top = stack.current.pop();
        if (top === 'sheet') setSheetOpen(false);
        else if (top === 'app') setAppOpen(false);
        else setRecentsOpen(false);
      }
      try {
        history.pushState({ trap: true }, '');
      } catch {}
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') goBack();
    };

    addEventListener('popstate', onPop);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('popstate', onPop);
      removeEventListener('keydown', onKey);
    };
  }, [answer, goBack]);

  const value = useMemo<UiValue>(
    () => ({
      sheetNode, sheetOpen, openSheet, closeSheet,
      appId, appOpen, launchId, origin, openApp, closeApp,
      running, recentsOpen, openRecents, closeRecents, killApp, killAll, goBack,
      toast, notify, clearToast,
      dialog, confirm, answer, params,
    }),
    [sheetNode, sheetOpen, openSheet, closeSheet, appId, appOpen, origin, openApp, closeApp, running, recentsOpen, openRecents, closeRecents, killApp, killAll, goBack, toast, notify, clearToast, dialog, confirm, answer, params],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('UiProvider is missing');
  return ctx;
}
