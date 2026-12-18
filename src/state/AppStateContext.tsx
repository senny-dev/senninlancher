import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import type { AppDef, AppFile, AppState, CalEvent, HomePos, Mode, Note, PerfMode, PinState, ThemeId, Todo, Wallpaper, WidgetId, WidgetSize } from '../types';
import { kvGet, kvSet } from '../lib/db';
import { BUILTIN_APPS, THEMES, WIDGET_IDS } from '../data/catalog';

const KEY = 'workspace_os_react_v1';
const LEGACY_KEY = 'workspace_os_m3_v3';
const DEFAULT_INSTALLED = ['store', 'notes', 'calc', 'clock', 'todo', 'converter', 'paint', 'calendar'];
const SEED_APPS = ['settings', 'studio', 'files', 'imageviewer', 'textviewer', 'musicplayer', 'videoplayer', 'pdfviewer', 'gallery'];
// seed 5 以降: ギャラリーとカレンダーを既存ユーザーにも追加する
const SEED_VERSION = 6;
const DEFAULT_FOLDERS = ['/ドキュメント', '/写真', '/音楽', '/動画', '/開発'];

export type Action =
  | { type: 'install'; id: string }
  | { type: 'uninstall'; id: string }
  | { type: 'restore'; app: AppDef }
  | { type: 'addShortcut'; app: AppDef }
  | { type: 'setTheme'; theme: ThemeId }
  | { type: 'setMode'; mode: Mode }
  | { type: 'setPerfMode'; mode: PerfMode }
  | { type: 'addNote'; note: Note }
  | { type: 'updateNote'; id: string; patch: Partial<Note> }
  | { type: 'deleteNote'; id: string }
  | { type: 'addTodo'; todo: Todo }
  | { type: 'toggleTodo'; id: string }
  | { type: 'deleteTodo'; id: string }
  | { type: 'addEvent'; event: CalEvent }
  | { type: 'deleteEvent'; id: string }
  | { type: 'addWidget'; id: WidgetId }
  | { type: 'removeWidget'; id: WidgetId }
  | { type: 'setWidgetSize'; id: WidgetId; size: WidgetSize }
  | { type: 'setHomeOrder'; order: string[] | null }
  | { type: 'setHomePos'; pos: Record<string, HomePos> }
  | { type: 'saveFile'; file: AppFile }
  | { type: 'deleteFile'; id: string }
  | { type: 'addFolder'; path: string }
  | { type: 'deleteFolder'; path: string }
  | { type: 'setPin'; pin: PinState | null }
  | { type: 'setAutoLock'; seconds: number }
  | { type: 'finishSetup' }
  | { type: 'setWallpaper'; wallpaper: Wallpaper | null }
  | { type: 'setLockWallpaper'; wallpaper: Wallpaper | null }
  | { type: 'setWallpaperLinked'; linked: boolean }
  | { type: 'setNotifyPermission'; permission: 'allowed' | 'denied' }
  | { type: 'setNotifyApp'; id: string; on: boolean }
  | { type: 'setNavBar'; navBar: 'thin' | 'normal' | 'thick' }
  | { type: 'setIconSize'; iconSize: 'auto' | 'small' | 'normal' | 'large' }
  | { type: 'setCameraPermission'; permission: 'allowed' | 'denied' | 'unset' }
  | { type: 'reset' };

function isArray<T>(v: unknown): v is T[] {
  return Array.isArray(v);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

function systemMode(): Mode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function migrateLegacyProjects(list: Record<string, unknown>[]): AppFile[] {
  return list.map(p => ({
    id: String(p.id),
    name: typeof p.name === 'string' ? p.name : '無題のアプリ',
    kind: 'project' as const,
    mime: 'application/x-workspace-project',
    size: 0,
    dir: '/開発',
    updated: '',
    content: JSON.stringify({ html: str(p.html) || str(p.code), css: str(p.css), js: str(p.js) }),
  }));
}

function sanitizePos(v: unknown): Record<string, HomePos> {
  if (!isRecord(v)) return {};
  const out: Record<string, HomePos> = {};
  for (const [k, p] of Object.entries(v)) {
    if (isRecord(p) && typeof p.p === 'number' && typeof p.c === 'number' && typeof p.r === 'number') out[k] = { p: p.p, c: p.c, r: p.r };
  }
  return out;
}

function sanitizePin(v: unknown): PinState | null {
  if (!isRecord(v)) return null;
  return typeof v.salt === 'string' && typeof v.hash === 'string' && typeof v.len === 'number' ? { salt: v.salt, hash: v.hash, len: v.len } : null;
}

function sanitizeWallpaper(v: unknown): Wallpaper | null {
  if (!isRecord(v)) return null;
  if (v.type === 'preset' && typeof v.id === 'string') return { type: 'preset', id: v.id };
  if (v.type === 'image' && typeof v.v === 'number') return { type: 'image', v: v.v };
  return null;
}

function sanitize(raw: Record<string, unknown>): AppState {
  const base = isArray<string>(raw.installed) ? raw.installed : DEFAULT_INSTALLED;
  const installed = typeof raw.seed === 'number' && raw.seed >= 4 ? base : [...base, ...SEED_APPS.filter(id => !base.includes(id))];
  const upgrade = typeof raw.seed !== 'number' || raw.seed < SEED_VERSION ? ['calendar', 'gallery', 'camera'] : [];
  const installedUpgraded = [...installed, ...upgrade.filter(id => !installed.includes(id))];
  const legacy = isArray<Record<string, unknown>>(raw.projects) ? migrateLegacyProjects(raw.projects) : [];
  const stored = isArray<AppFile>(raw.files) ? raw.files.map(f => ({ ...f, dir: typeof f.dir === 'string' ? f.dir : '/' })) : [];
  let folders = isArray<string>(raw.folders) ? raw.folders : DEFAULT_FOLDERS;
  if (legacy.length && !folders.includes('/開発')) folders = [...folders, '/開発'];
  const widgets = (isArray<string>(raw.widgets) ? raw.widgets : [])
    .map(w => (w === 'todos' ? 'tasks' : w))
    .filter((w): w is WidgetId => (WIDGET_IDS as string[]).includes(w));
  const theme: ThemeId = THEMES.find(t => t.id === raw.theme)?.id ?? 'blue';
  const mode: Mode = raw.mode === 'dark' || raw.mode === 'light' ? raw.mode : systemMode();
  return {
    theme,
    mode,
    perfMode: raw.perfMode === 'low' || raw.perfMode === 'full' ? raw.perfMode : 'auto',
    installed: installedUpgraded.includes('store') ? installedUpgraded : ['store', ...installedUpgraded],
    custom: isArray<AppDef>(raw.custom) ? raw.custom : [],
    notes: isArray<Note>(raw.notes) ? raw.notes : [],
    todos: isArray<Todo>(raw.todos) ? raw.todos : [],
    events: isArray<CalEvent>(raw.events) ? raw.events : [],
    widgets,
    widgetSizes: raw.gridVersion === 2 && isRecord(raw.widgetSizes) ? (raw.widgetSizes as AppState['widgetSizes']) : {},
    gridVersion: 2,
    files: [...stored, ...legacy],
    folders,
    homeOrder: isArray<string>(raw.homeOrder) ? raw.homeOrder : null,
    homePos: sanitizePos(raw.homePos),
    appOrder: isArray<string>(raw.appOrder) ? raw.appOrder : null,
    seed: SEED_VERSION,
    wallpaper: sanitizeWallpaper(raw.wallpaper),
    lockWallpaper: sanitizeWallpaper(raw.lockWallpaper),
    wallpaperLinked: raw.wallpaperLinked !== false,
    notifyPermission: raw.notifyPermission === 'allowed' || raw.notifyPermission === 'denied' ? raw.notifyPermission : 'unset',
    notifyApps: isRecord(raw.notifyApps) ? (raw.notifyApps as Record<string, boolean>) : {},
    navBar: raw.navBar === 'thin' || raw.navBar === 'thick' ? raw.navBar : 'normal',
    iconSize: raw.iconSize === 'small' || raw.iconSize === 'normal' || raw.iconSize === 'large' ? raw.iconSize : 'auto',
    cameraPermission: raw.cameraPermission === 'allowed' || raw.cameraPermission === 'denied' ? raw.cameraPermission : 'unset',
    pin: sanitizePin(raw.pin),
    autoLock: typeof raw.autoLock === 'number' ? raw.autoLock : 0,
    setupDone: raw.setupDone === true || typeof raw.seed === 'number' || typeof raw.gridVersion === 'number' || isArray<string>(raw.installed),
  };
}

function readRaw(key: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function removeProjects(s: AppState, removed: AppFile[], files: AppFile[]): AppState {
  const ids = removed.filter(f => f.kind === 'project').map(f => `proj-${f.id}`);
  return { ...s, files, custom: s.custom.filter(c => !ids.includes(c.id)), installed: s.installed.filter(x => !ids.includes(x)) };
}

function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'install':
      return s.installed.includes(a.id) ? s : { ...s, installed: [...s.installed, a.id] };
    case 'uninstall':
      return { ...s, installed: s.installed.filter(x => x !== a.id), custom: s.custom.filter(x => x.id !== a.id) };
    case 'restore': {
      const isBuiltin = BUILTIN_APPS.some(b => b.id === a.app.id);
      const custom = !isBuiltin && !s.custom.some(c => c.id === a.app.id) ? [...s.custom, a.app] : s.custom;
      const installed = s.installed.includes(a.app.id) ? s.installed : [...s.installed, a.app.id];
      return { ...s, custom, installed };
    }
    case 'addShortcut':
      return {
        ...s,
        custom: [...s.custom.filter(c => c.id !== a.app.id), a.app],
        installed: s.installed.includes(a.app.id) ? s.installed : [...s.installed, a.app.id],
      };
    case 'setTheme':
      return { ...s, theme: a.theme };
    case 'setMode':
      return { ...s, mode: a.mode };
    case 'setPerfMode':
      return { ...s, perfMode: a.mode };
    case 'addNote':
      return { ...s, notes: [a.note, ...s.notes] };
    case 'updateNote':
      return { ...s, notes: s.notes.map(n => (n.id === a.id ? { ...n, ...a.patch } : n)) };
    case 'deleteNote':
      return { ...s, notes: s.notes.filter(n => n.id !== a.id) };
    case 'addTodo':
      return { ...s, todos: [a.todo, ...s.todos] };
    case 'toggleTodo':
      return { ...s, todos: s.todos.map(t => (t.id === a.id ? { ...t, done: !t.done } : t)) };
    case 'deleteTodo':
      return { ...s, todos: s.todos.filter(t => t.id !== a.id) };
    case 'addEvent':
      return { ...s, events: [...s.events, a.event].sort((x, y) => `${x.date}${x.time}`.localeCompare(`${y.date}${y.time}`)) };
    case 'deleteEvent':
      return { ...s, events: s.events.filter(e => e.id !== a.id) };
    case 'addWidget':
      return s.widgets.includes(a.id) ? s : { ...s, widgets: [...s.widgets, a.id] };
    case 'removeWidget':
      return { ...s, widgets: s.widgets.filter(w => w !== a.id) };
    case 'setWidgetSize':
      return { ...s, widgetSizes: { ...s.widgetSizes, [a.id]: a.size } };
    case 'setHomeOrder':
      return { ...s, homeOrder: a.order, homePos: a.order === null ? {} : s.homePos };
    case 'setHomePos':
      return { ...s, homePos: a.pos };
    case 'saveFile': {
      const exists = s.files.some(f => f.id === a.file.id);
      const files = exists ? s.files.map(f => (f.id === a.file.id ? a.file : f)) : [...s.files, a.file];
      const appId = `proj-${a.file.id}`;
      const custom = a.file.kind === 'project' ? s.custom.map(c => (c.id === appId ? { ...c, name: a.file.name } : c)) : s.custom;
      return { ...s, files, custom };
    }
    case 'deleteFile':
      return removeProjects(s, s.files.filter(f => f.id === a.id), s.files.filter(f => f.id !== a.id));
    case 'addFolder':
      return s.folders.includes(a.path) ? s : { ...s, folders: [...s.folders, a.path] };
    case 'deleteFolder': {
      const inside = (dir: string) => dir === a.path || dir.startsWith(a.path + '/');
      const next = { ...s, folders: s.folders.filter(f => f !== a.path && !f.startsWith(a.path + '/')) };
      return removeProjects(next, s.files.filter(f => inside(f.dir)), s.files.filter(f => !inside(f.dir)));
    }
    case 'setPin':
      return { ...s, pin: a.pin };
    case 'setAutoLock':
      return { ...s, autoLock: a.seconds };
    case 'finishSetup':
      return { ...s, setupDone: true };
    case 'setWallpaper':
      return { ...s, wallpaper: a.wallpaper };
    case 'setLockWallpaper':
      return { ...s, lockWallpaper: a.wallpaper };
    case 'setNotifyPermission':
      return { ...s, notifyPermission: a.permission };
    case 'setNavBar':
      return { ...s, navBar: a.navBar };
    case 'setIconSize':
      return { ...s, iconSize: a.iconSize };
    case 'setCameraPermission':
      return { ...s, cameraPermission: a.permission };
    case 'setNotifyApp':
      return { ...s, notifyApps: { ...s.notifyApps, [a.id]: a.on } };
    case 'setWallpaperLinked':
      // 別々にする瞬間、今のホームの背景をロック画面の初期値としてコピーする
      return { ...s, wallpaperLinked: a.linked, lockWallpaper: !a.linked && !s.lockWallpaper ? s.wallpaper : s.lockWallpaper };
    case 'reset':
      return sanitize({});
  }
}

export function appById(state: AppState, id: string): AppDef | undefined {
  return [...BUILTIN_APPS, ...state.custom].find(a => a.id === id);
}

export function orderedKeys(state: AppState): string[] {
  const base = [...state.widgets.map(w => `w:${w}`), ...state.installed.map(a => `a:${a}`)];
  if (!state.homeOrder) return base;
  const valid = new Set(base);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of state.homeOrder) {
    if (valid.has(k) && !seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  for (const k of base) if (!seen.has(k)) out.push(k);
  return out;
}

const StateContext = createContext<{ state: AppState; dispatch: Dispatch<Action> } | null>(null);

async function loadState(): Promise<AppState> {
  try {
    const saved = await kvGet<unknown>('state');
    if (isRecord(saved)) return sanitize(saved);
  } catch {}
  return sanitize(readRaw(KEY) ?? readRaw(LEGACY_KEY) ?? {});
}

function StateHost({ initial, children }: { initial: AppState; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);

  useEffect(() => {
    const t = window.setTimeout(() => {
      kvSet('state', state).catch(() => {});
    }, 250);
    return () => window.clearTimeout(t);
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StateContext.Provider value={value}>{children}</StateContext.Provider>;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [initial, setInitial] = useState<AppState | null>(null);

  useEffect(() => {
    let alive = true;
    loadState().then(s => {
      if (alive) setInitial(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!initial) {
    return (
      <div className="splash" role="status" aria-label="読み込み中">
        <span className="splash-mark" />
      </div>
    );
  }
  return <StateHost initial={initial}>{children}</StateHost>;
}

export function useAppState() {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error('AppStateProvider is missing');
  return ctx;
}
