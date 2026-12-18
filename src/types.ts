export type ThemeId = 'blue' | 'teal' | 'purple' | 'coral';
export type Mode = 'light' | 'dark';
export type PerfMode = 'auto' | 'low' | 'full';
export type WidgetId = 'date' | 'clock' | 'notes' | 'tasks';

export interface WidgetSize {
  w: number;
  h: number;
}

export interface AppDef {
  id: string;
  name: string;
  icon: string;
  color: string;
  category: string;
  desc: string;
  system?: boolean;
  url?: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updated: string;
}

export interface Todo {
  id: string;
  text: string;
  done: boolean;
}

export type FileKind = 'text' | 'code' | 'html' | 'image' | 'audio' | 'video' | 'pdf' | 'project' | 'other';

export interface AppFile {
  id: string;
  name: string;
  kind: FileKind;
  mime: string;
  size: number;
  dir: string;
  updated: string;
  content?: string;
  blobId?: string;
}

export interface AppState {
  theme: ThemeId;
  mode: Mode;
  perfMode: PerfMode;
  installed: string[];
  custom: AppDef[];
  notes: Note[];
  todos: Todo[];
  widgets: WidgetId[];
  widgetSizes: Partial<Record<WidgetId, WidgetSize>>;
  gridVersion: number;
  files: AppFile[];
  folders: string[];
  homeOrder: string[] | null;
  appOrder: string[] | null;
  seed: number;
  pin: PinState | null;
  autoLock: number;
  setupDone: boolean;
}

export interface PinState {
  salt: string;
  hash: string;
  len: number;
}
