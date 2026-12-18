import { useSyncExternalStore } from 'react';
import { uid } from './format';

/** ウェブOS内の通知（画面上部のバナーと、通知センターの一覧） */
export interface Notice {
  id: string;
  title: string;
  body: string;
  /** タップしたときに開くアプリ */
  appId?: string;
  time: number;
  read: boolean;
}

interface Snap {
  items: Notice[];
  banner: Notice | null;
}

let snap: Snap = { items: [], banner: null };
const subs = new Set<() => void>();
const get = () => snap;
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const set = (p: Partial<Snap>) => {
  snap = { ...snap, ...p };
  subs.forEach(f => f());
};

export function useNotices(): Snap & { unread: number } {
  const s = useSyncExternalStore(subscribe, get, get);
  return { ...s, unread: s.items.filter(i => !i.read).length };
}

export function pushNotice(n: { title: string; body: string; appId?: string }) {
  const item: Notice = { id: uid('n'), time: Date.now(), read: false, ...n };
  set({ items: [item, ...snap.items].slice(0, 50), banner: item });
}

export const dismissBanner = () => set({ banner: null });

export function markAllRead() {
  if (snap.items.some(i => !i.read)) set({ items: snap.items.map(i => ({ ...i, read: true })) });
}

export const clearNotices = () => set({ items: [], banner: null });

export function removeNotice(id: string) {
  set({ items: snap.items.filter(i => i.id !== id), banner: snap.banner?.id === id ? null : snap.banner });
}
