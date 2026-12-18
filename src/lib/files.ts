import type { AppFile, FileKind } from '../types';
import { getBlob } from './blobs';

const CODE_EXT = ['js', 'ts', 'jsx', 'tsx', 'css', 'json', 'md', 'py', 'java', 'c', 'cpp', 'rs', 'go', 'xml', 'yml', 'yaml', 'sh'];

export function kindOfFile(name: string, mime: string): FileKind {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (mime === 'text/html' || ext === 'html' || ext === 'htm') return 'html';
  if (CODE_EXT.includes(ext) || /javascript|json|css|xml/.test(mime)) return 'code';
  if (mime.startsWith('text/') || ['txt', 'log', 'csv'].includes(ext)) return 'text';
  return 'other';
}

export const KIND_ICON: Record<FileKind, string> = {
  text: 'description',
  code: 'code',
  html: 'html',
  image: 'image',
  audio: 'music_note',
  video: 'movie',
  pdf: 'picture_as_pdf',
  project: 'code_blocks',
  other: 'draft',
};

export const KIND_LABEL: Record<FileKind, string> = {
  text: 'テキスト',
  code: 'コード',
  html: 'HTML',
  image: '画像',
  audio: '音声',
  video: '動画',
  pdf: 'PDF',
  project: 'アプリ',
  other: 'ファイル',
};

export function viewerFor(kind: FileKind): string | null {
  switch (kind) {
    case 'image':
      return 'imageviewer';
    case 'audio':
      return 'musicplayer';
    case 'video':
      return 'videoplayer';
    case 'pdf':
      return 'pdfviewer';
    case 'text':
      return 'textviewer';
    case 'code':
    case 'html':
    case 'project':
      return 'studio';
    default:
      return null;
  }
}

export function formatSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export const parentOf = (path: string) => {
  if (path === '/') return '/';
  const i = path.lastIndexOf('/');
  return i <= 0 ? '/' : path.slice(0, i);
};

export const childFolders = (folders: string[], dir: string) => folders.filter(f => parentOf(f) === dir);

export const crumbsOf = (dir: string): { label: string; path: string }[] => {
  const parts = dir.split('/').filter(Boolean);
  const out = [{ label: 'ホーム', path: '/' }];
  let acc = '';
  for (const p of parts) {
    acc += `/${p}`;
    out.push({ label: p, path: acc });
  }
  return out;
};

export async function fileBlob(f: AppFile): Promise<Blob | undefined> {
  if (f.blobId) return getBlob(f.blobId);
  if (f.content !== undefined) return new Blob([f.content], { type: f.mime || 'text/plain' });
  return undefined;
}

export async function readText(f: AppFile): Promise<string> {
  if (f.content !== undefined) return f.content;
  const b = await fileBlob(f);
  return b ? b.text() : '';
}
