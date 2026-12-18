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

export interface CalEvent {
  id: string;
  date: string;
  time: string;
  title: string;
}

export interface HomePos {
  p: number;
  c: number;
  r: number;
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
  events: CalEvent[];
  widgets: WidgetId[];
  widgetSizes: Partial<Record<WidgetId, WidgetSize>>;
  gridVersion: number;
  files: AppFile[];
  folders: string[];
  homeOrder: string[] | null;
  homePos: Record<string, HomePos>;
  appOrder: string[] | null;
  seed: number;
  pin: PinState | null;
  autoLock: number;
  setupDone: boolean;
  wallpaper: Wallpaper | null;
  /** ロック画面の背景（ホームと別々にする場合のみ使う） */
  lockWallpaper: Wallpaper | null;
  /** true: ホームとロック画面で同じ背景 / false: 別々の背景 */
  wallpaperLinked: boolean;
  /** 通知の許可: unset=未回答（起動時に聞く）/ allowed / denied */
  notifyPermission: 'unset' | 'allowed' | 'denied';
  /** アプリごとの通知の許可（未設定は許可） */
  notifyApps: Record<string, boolean>;
  /** ホームバーの厚さ */
  navBar: 'thin' | 'normal' | 'thick';
  /** アプリアイコンの大きさ: auto=画面幅に合わせる */
  iconSize: 'auto' | 'small' | 'normal' | 'large';
  /** カメラの許可: unset=未回答 / allowed / denied */
  cameraPermission: 'unset' | 'allowed' | 'denied';
}

export interface PinState {
  salt: string;
  hash: string;
  len: number;
}

export type Wallpaper = { type: 'preset'; id: string } | { type: 'image'; v: number };
