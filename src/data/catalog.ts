import type { AppDef, ThemeId, WidgetId, WidgetSize } from '../types';

export const BUILTIN_APPS: AppDef[] = [
  { id: 'gallery', name: 'ギャラリー', icon: 'photo_library', color: '#ea4335', category: 'メディア', desc: '写真と動画をまとめて表示。日付順の一覧とアルバムで整理できます。', system: true },
  { id: 'camera', name: 'カメラ', icon: 'photo_camera', color: '#3c4043', category: 'メディア', desc: 'カメラで撮影した写真は、写真フォルダに保存されます。' },
  { id: 'calendar', name: 'カレンダー', icon: 'calendar_month', color: '#1a73e8', category: '生産性', desc: '月表示のカレンダーで予定を追加・確認・削除できます。' },
  { id: 'imageviewer', name: '画像ビューア', icon: 'image', color: '#ea4335', category: 'メディア', desc: '画像を表示します。前後の画像に移動、拡大・回転ができます。' },
  { id: 'textviewer', name: 'テキストビューア', icon: 'article', color: '#4285f4', category: '生産性', desc: 'テキストファイルの内容を表示します。' },
  { id: 'musicplayer', name: '音楽プレーヤー', icon: 'library_music', color: '#e91e63', category: 'メディア', desc: '音声ファイルを再生します。フォルダ内の曲を順に再生できます。' },
  { id: 'videoplayer', name: '動画プレーヤー', icon: 'smart_display', color: '#673ab7', category: 'メディア', desc: '動画ファイルを再生します。全画面表示に対応しています。' },
  { id: 'pdfviewer', name: 'PDFビューア', icon: 'picture_as_pdf', color: '#d93025', category: 'メディア', desc: 'PDFファイルを表示します。' },
  { id: 'settings', name: '設定', icon: 'settings', color: '#5f6368', category: 'システム', desc: '外観・パフォーマンス・ホーム・データを管理します。', system: true },
  { id: 'studio', name: 'コードエディタ', icon: 'code_blocks', color: '#34a853', category: '開発', desc: 'コードを編集して、HTMLアプリとして実行・ホームに追加できます。' },
  { id: 'files', name: 'ファイル', icon: 'folder', color: '#fbbc04', category: '生産性', desc: 'ファイルのアップロード・整理・表示・ダウンロードを行います。' },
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
