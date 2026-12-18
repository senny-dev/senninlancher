import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import type { AppDef, AppFile, AppState, Mode, Note, PerfMode, Project, ThemeId, Todo, WidgetId, WidgetSize } from '../types';
import { BUILTIN_APPS, THEMES, WIDGET_IDS } from '../data/catalog';

const KEY = 'workspace_os_react_v1';
const LEGACY_KEY = 'workspace_os_m3_v3';
const DEFAULT_INSTALLED = ['store', 'notes', 'calc', 'clock', 'todo', 'converter', 'paint'];

export type Action =
  | { type: 'install'; id: string }
  | { type: 'uninstall'; id: string }
  | { type: 'restore'; app: AppDef }
  | { type: 'addShortcut'; app: AppDef }
  | { type: 'setTheme'; theme: ThemeId }
  | { type: 'setMode'; mode: Mode }
  | { type: 'addNote'; note: Note }
  | { type: 'updateNote'; id: string; patch: Partial<Note> }
  | { type: 'deleteNote'; id: string }
  | { type: 'addTodo'; todo: Todo }
  | { type: 'toggleTodo'; id: string }
  | { type: 'deleteTodo'; id: string }
  | { type: 'addWidget'; id: WidgetId }
  | { type: 'removeWidget'; id: WidgetId }
  | { type: 'setAppOrder'; order: string[] }
  | { type: 'setWidgetSize'; id: WidgetId; size: WidgetSize }
  | { type: 'setPerfMode'; mode: PerfMode }
  | { type: 'saveProject'; project: Project }
  | { type: 'deleteProject'; id: string }
  | { type: 'saveFile'; file: AppFile }
  | { type: 'deleteFile'; id: string }
  | { type: 'reset' }
  | { type: 'addPage0App'; id: string }
  | { type: 'removePage0App'; id: string };

function isArray<T>(v: unknown): v is T[] {
  return Array.isArray(v);
}

function systemMode(): Mode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function migrateProject(p: Record<string, unknown>): Project {
  return {
    id: String(p.id),
    name: typeof p.name === 'string' ? p.name : '無題のアプリ',
    html: typeof p.html === 'string' ? p.html : typeof p.code === 'string' ? p.code : '',
    css: typeof p.css === 'string' ? p.css : '',
    js: typeof p.js === 'string' ? p.js : '',
  };
}

function sanitize(raw: Record<string, unknown>): AppState {
  const SEED_APPS = ['settings', 'studio', 'files'];
  const base = isArray<string>(raw.installed) ? raw.installed : DEFAULT_INSTALLED;
  const installed = raw.seed === 2 ? base : [...base, ...SEED_APPS.filter(id => !base.includes(id))];
  const widgets = (isArray<string>(raw.widgets) ? raw.widgets : [])
    .map(w => (w === 'todos' ? 'tasks' : w))
    .filter((w): w is WidgetId => (WIDGET_IDS as string[]).includes(w));
  const theme: ThemeId = THEMES.find(t => t.id === raw.theme)?.id ?? 'blue';
  const mode: Mode = raw.mode === 'dark' || raw.mode === 'light' ? raw.mode : systemMode();
  return {
    theme,
    mode,
    installed: installed.includes('store') ? installed : ['store', ...installed],
    custom: isArray<AppDef>(raw.custom) ? raw.custom : [],
    notes: isArray<Note>(raw.notes) ? raw.notes : [],
    todos: isArray<Todo>(raw.todos) ? raw.todos : [],
    widgets,
    appOrder: isArray<string>(raw.appOrder) ? raw.appOrder : null,
    perfMode: raw.perfMode === 'low' || raw.perfMode === 'full' ? raw.perfMode : 'auto',
    widgetSizes: raw.gridVersion === 2 && isRecord(raw.widgetSizes) ? (raw.widgetSizes as AppState['widgetSizes']) : {},
    gridVersion: 2,
    projects: isArray<Record<string, unknown>>(raw.projects) ? raw.projects.map(migrateProject) : [],
    files: isArray<AppFile>(raw.files) ? raw.files : [],
    seed: 2,
    page0Apps: isArray<string>(raw.page0Apps) ? raw.page0Apps : [],
  };
}

function readRaw(key: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function load(): AppState {
  return sanitize(readRaw(KEY) ?? readRaw(LEGACY_KEY) ?? {});
}

function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'install':
      return s.installed.includes(a.id) ? s : { ...s, installed: [...s.installed, a.id] };
    case 'uninstall':
      return { ...s, installed: s.installed.filter(x => x !== a.id), custom: s.custom.filter(x => x.id !== a.id), page0Apps: s.page0Apps.filter(x => x !== a.id) };
    case 'restore': {
      const isBuiltin = BUILTIN_APPS.some(b => b.id === a.app.id);
      const custom = !isBuiltin && !s.custom.some(c => c.id === a.app.id) ? [...s.custom, a.app] : s.custom;
      const installed = s.installed.includes(a.app.id) ? s.installed : [...s.installed, a.app.id];
      return { ...s, custom, installed };
    }
    case 'addShortcut':
      return { ...s, custom: [...s.custom, a.app], installed: [...s.installed, a.app.id] };
    case 'setTheme':
      return { ...s, theme: a.theme };
    case 'setMode':
      return { ...s, mode: a.mode };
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
    case 'addWidget':
      return s.widgets.includes(a.id) ? s : { ...s, widgets: [...s.widgets, a.id] };
    case 'removeWidget':
      return { ...s, widgets: s.widgets.filter(w => w !== a.id) };
    case 'setAppOrder':
      return { ...s, appOrder: a.order };
    case 'setWidgetSize':
      return { ...s, widgetSizes: { ...s.widgetSizes, [a.id]: a.size } };
    case 'setPerfMode':
      return { ...s, perfMode: a.mode };
    case 'saveProject': {
      const exists = s.projects.some(p => p.id === a.project.id);
      const appId = `proj-${a.project.id}`;
      return {
        ...s,
        projects: exists ? s.projects.map(p => (p.id === a.project.id ? a.project : p)) : [...s.projects, a.project],
        custom: s.custom.map(c => (c.id === appId ? { ...c, name: a.project.name } : c)),
      };
    }
    case 'deleteProject': {
      const appId = `proj-${a.id}`;
      return {
        ...s,
        projects: s.projects.filter(p => p.id !== a.id),
        custom: s.custom.filter(c => c.id !== appId),
        installed: s.installed.filter(x => x !== appId),
        page0Apps: s.page0Apps.filter(x => x !== appId),
      };
    }
    case 'addPage0App':
      return s.page0Apps.includes(a.id) ? s : { ...s, page0Apps: [...s.page0Apps, a.id] };
    case 'removePage0App':
      return { ...s, page0Apps: s.page0Apps.filter(x => x !== a.id) };
    case 'saveFile': {
      const exists = s.files.some(f => f.id === a.file.id);
      return { ...s, files: exists ? s.files.map(f => (f.id === a.file.id ? a.file : f)) : [...s.files, a.file] };
    }
    case 'deleteFile':
      return { ...s, files: s.files.filter(f => f.id !== a.id) };
    case 'reset':
      return sanitize({});
  }
}

export function appById(state: AppState, id: string): AppDef | undefined {
  return [...BUILTIN_APPS, ...state.custom].find(a => a.id === id);
}

export function installedOrdered(state: AppState): string[] {
  const { installed, appOrder } = state;
  if (!appOrder) return installed;
  return [...appOrder.filter(id => installed.includes(id)), ...installed.filter(id => !appOrder.includes(id))];
}

const StateContext = createContext<{ state: AppState; dispatch: Dispatch<Action> } | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StateContext.Provider value={value}>{children}</StateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error('AppStateProvider is missing');
  return ctx;
}
