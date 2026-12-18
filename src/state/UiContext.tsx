import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type Kind = 'sheet' | 'app';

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
  origin: Origin | null;
  openApp: (id: string, origin?: Origin) => void;
  closeApp: () => void;
  recent: string[];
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
  const [recent, setRecent] = useState<string[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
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
        try {
          history.pushState({ trap: true }, '');
        } catch {}
        return;
      }
      const top = stack.current.pop();
      if (top === 'sheet') setSheetOpen(false);
      else if (top === 'app') setAppOpen(false);
      else {
        try {
          history.pushState({ trap: true }, '');
        } catch {}
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (resolver.current) {
        answer(false);
        return;
      }
      const top = stack.current.at(-1);
      if (top === 'sheet') {
        setSheetOpen(false);
        popEntry('sheet');
      } else if (top === 'app') {
        setAppOpen(false);
        popEntry('app');
      }
    };

    addEventListener('popstate', onPop);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('popstate', onPop);
      removeEventListener('keydown', onKey);
    };
  }, [popEntry, answer]);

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
    (id: string, o?: Origin) => {
      setAppId(id);
      setOrigin(o ?? null);
      setRecent(r => [id, ...r.filter(x => x !== id)].slice(0, 12));
      if (!stack.current.includes('app')) pushEntry('app');
      setAppOpen(true);
    },
    [pushEntry],
  );

  const closeApp = useCallback(() => {
    setAppOpen(false);
    popEntry('app');
  }, [popEntry]);

  const clearToast = useCallback(() => {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const notify = useCallback((message: string, action?: ToastAction) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, action });
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const value = useMemo<UiValue>(
    () => ({
      sheetNode, sheetOpen, openSheet, closeSheet,
      appId, appOpen, origin, openApp, closeApp,
      recent, toast, notify, clearToast,
      dialog, confirm, answer,
    }),
    [sheetNode, sheetOpen, openSheet, closeSheet, appId, appOpen, origin, openApp, closeApp, recent, toast, notify, clearToast, dialog, confirm, answer],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('UiProvider is missing');
  return ctx;
}
