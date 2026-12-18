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
  projects: Project[];
  files: AppFile[];
  seed: number;
  page0Apps: string[];
  appOrder: string[] | null;
}

export interface Project {
  id: string;
  name: string;
  html: string;
  css: string;
  js: string;
}

export interface AppFile {
  id: string;
  name: string;
  kind: 'text' | 'code' | 'html';
  content: string;
  updated: string;
}
