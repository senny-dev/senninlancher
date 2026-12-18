import type { AppDef, ThemeId, WidgetId, WidgetSize } from '../types';

export const BUILTIN_APPS: AppDef[] = [
  { id: 'settings', name: '設定', icon: 'settings', color: '#5f6368', category: 'システム', desc: '外観・パフォーマンス・ホーム・データを管理します。', system: true },
  { id: 'studio', name: 'アプリ開発スタジオ', icon: 'code_blocks', color: '#34a853', category: '開発', desc: 'HTMLとJavaScriptで小さなアプリを作り、ホームに追加できます。' },
  { id: 'files', name: 'ファイル', icon: 'folder', color: '#fbbc04', category: '生産性', desc: '端末内のテキストやコードを作成・編集・ダウンロードします。' },
  { id: 'store', name: 'ストア', icon: 'shopping_bag', color: '#4285f4', category: 'システム', desc: 'アプリをインストール・削除できます。', system: true },
  { id: 'notes', name: 'メモ帳', icon: 'edit_note', color: '#fbbc04', category: '生産性', desc: '自動保存に対応したメモアプリ。作成・編集・削除ができます。' },
  { id: 'calc', name: '電卓', icon: 'calculate', color: '#ea4335', category: 'ツール', desc: '四則演算とパーセント計算に対応した電卓。' },
  { id: 'clock', name: '時計・タイマー', icon: 'schedule', color: '#34a853', category: 'ツール', desc: '現在時刻、ストップウォッチ、カウントダウンタイマー。' },
  { id: 'todo', name: 'ToDo', icon: 'check_circle', color: '#4285f4', category: '生産性', desc: 'タスクの追加・完了チェック・削除。端末内に保存されます。' },
  { id: 'converter', name: '単位変換', icon: 'straighten', color: '#34a853', category: 'ツール', desc: '長さ・重さ・温度をリアルタイムで相互変換。' },
  { id: 'paint', name: 'ペイント', icon: 'brush', color: '#ea4335', category: 'クリエイティブ', desc: '指やマウスで自由に描画し、PNGで保存できます。' },
  { id: 'palette', name: 'カラーパレット', icon: 'palette', color: '#a142f4', category: 'クリエイティブ', desc: '現在のテーマカラーを確認し、HEXコードをコピー。' },
  { id: 'json', name: 'JSON整形', icon: 'data_object', color: '#4285f4', category: '開発', desc: 'JSONの整形・圧縮・構文チェック。' },
  { id: 'counter', name: '文字数カウント', icon: 'format_size', color: '#fbbc04', category: '生産性', desc: '文字数・空白除く文字数・行数・単語数を集計。' },
  { id: 'password', name: 'パスワード生成', icon: 'password', color: '#34a853', category: 'ツール', desc: '長さと文字種を指定して安全なパスワードを生成。' },
  { id: 'pomodoro', name: 'ポモドーロ', icon: 'timer', color: '#ea4335', category: '生産性', desc: '25分の集中と5分の休憩を繰り返すタイマー。' },
  { id: 'base64', name: 'Base64変換', icon: 'code', color: '#5f6368', category: '開発', desc: 'UTF-8テキストをBase64へエンコード・デコード。' },
];

export const STORE_CATEGORIES = ['すべて', '生産性', 'ツール', 'クリエイティブ', '開発'];

export const PICK_ICONS = ['public', 'star', 'bolt', 'rocket_launch', 'bookmark', 'folder', 'terminal', 'newspaper', 'school', 'work', 'favorite', 'music_note', 'photo_camera', 'sports_esports', 'shopping_cart', 'map'];

export const PICK_COLORS = ['#1a73e8', '#00897b', '#7e57c2', '#e64a19', '#ea4335', '#43a047', '#f9a825', '#ec407a', '#0288d1', '#546e7a'];

export const THEMES: { id: ThemeId; name: string; color: string }[] = [
  { id: 'blue', name: 'Google Blue', color: '#1a73e8' },
  { id: 'teal', name: 'Teal', color: '#006a60' },
  { id: 'purple', name: 'Purple', color: '#6750a4' },
  { id: 'coral', name: 'Coral', color: '#a23e1a' },
];

export const WIDGET_IDS: WidgetId[] = ['clock', 'date', 'notes', 'tasks'];

export const WIDGET_META: Record<WidgetId, { name: string; desc: string; openApp?: string; size: WidgetSize }> = {
  clock: { name: '時計', desc: '秒針つきの現在時刻', size: { w: 4, h: 2 } },
  date: { name: '日付', desc: '今日と今週のカレンダー', size: { w: 2, h: 4 } },
  notes: { name: 'メモ', desc: '最新のメモを表示', openApp: 'notes', size: { w: 2, h: 2 } },
  tasks: { name: 'タスク', desc: '未完了タスクの進み具合', openApp: 'todo', size: { w: 2, h: 2 } },
};
