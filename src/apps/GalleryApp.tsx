import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { fileBlob } from '../lib/files';
import { uploadFiles } from './FilesApp';
import { EASE, DUR } from '../lib/motion';
import type { AppFile } from '../types';

type Tab = 'photos' | 'albums';
type Filter = 'all' | 'image' | 'video';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'すべて' },
  { id: 'image', label: '写真' },
  { id: 'video', label: '動画' },
];

const isMedia = (f: AppFile) => f.kind === 'image' || f.kind === 'video';
const albumName = (dir: string) => dir.split('/').filter(Boolean).pop() ?? 'ホーム';

/** ファイルのBlob URLを作成し、アンマウント時に解放する */
function useThumbUrl(file: AppFile): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    fileBlob(file).then(b => {
      if (b && alive) {
        made = URL.createObjectURL(b);
        setUrl(made);
      }
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file.id, file.blobId, file.content]);
  return url;
}

function Tile({ file, onOpen }: { file: AppFile; onOpen: (f: AppFile, x: number, y: number) => void }) {
  const url = useThumbUrl(file);
  const video = file.kind === 'video';
  return (
    <button type="button" className="gal-tile" aria-label={`${file.name}を開く`} onClick={e => onOpen(file, e.clientX, e.clientY)}>
      {url && (video ? <video src={`${url}#t=0.1`} muted preload="metadata" playsInline /> : <img src={url} alt="" loading="lazy" decoding="async" />)}
      {video && (
        <span className="gal-badge">
          <Icon name="play_arrow" size={16} />
        </span>
      )}
    </button>
  );
}

function Grid({ files, onOpen }: { files: AppFile[]; onOpen: (f: AppFile, x: number, y: number) => void }) {
  // 新しいものを先頭に（ファイルは追加順で保存されている）
  const groups = useMemo(() => {
    const map = new Map<string, AppFile[]>();
    for (const f of [...files].reverse()) {
      const key = f.updated || '日付なし';
      map.set(key, [...(map.get(key) ?? []), f]);
    }
    return [...map.entries()];
  }, [files]);

  return (
    <div className="gal-groups">
      {groups.map(([date, list]) => (
        <section key={date} className="gal-group">
          <h2 className="gal-date">{date}</h2>
          <div className="gal-grid">
            {list.map(f => (
              <Tile key={f.id} file={f} onOpen={onOpen} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function AlbumCard({ dir, files, onOpen }: { dir: string; files: AppFile[]; onOpen: () => void }) {
  const cover = files[files.length - 1];
  const url = useThumbUrl(cover);
  return (
    <button type="button" className="gal-album" onClick={onOpen} aria-label={`${albumName(dir)}（${files.length}件）`}>
      <span className="gal-album-cover">
        {url && (cover.kind === 'video' ? <video src={`${url}#t=0.1`} muted preload="metadata" playsInline /> : <img src={url} alt="" loading="lazy" />)}
      </span>
      <b>{albumName(dir)}</b>
      <small>{files.length}件</small>
    </button>
  );
}

export function GalleryApp() {
  const { state, dispatch } = useAppState();
  const { openApp, notify } = useUi();
  const [tab, setTab] = useState<Tab>('photos');
  const [filter, setFilter] = useState<Filter>('all');
  const [album, setAlbum] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const input = useRef<HTMLInputElement>(null);

  const media = useMemo(() => state.files.filter(isMedia), [state.files]);
  const shown = useMemo(() => (filter === 'all' ? media : media.filter(f => f.kind === filter)), [media, filter]);

  const albums = useMemo(() => {
    const map = new Map<string, AppFile[]>();
    for (const f of media) map.set(f.dir, [...(map.get(f.dir) ?? []), f]);
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'ja'));
  }, [media]);

  const albumFiles = album ? media.filter(f => f.dir === album) : [];

  const open = (f: AppFile, x: number, y: number) => openApp(f.kind === 'video' ? 'videoplayer' : 'imageviewer', { x, y }, f.id);

  const upload = (list: FileList) => {
    const all = Array.from(list);
    const images = all.filter(f => f.type.startsWith('image/'));
    const videos = all.filter(f => f.type.startsWith('video/'));
    if (images.length) uploadFiles(images, '/写真', dispatch, notify);
    if (videos.length) uploadFiles(videos, '/動画', dispatch, notify);
    if (!images.length && !videos.length) notify('画像または動画を選んでください');
  };

  const openAlbum = (d: string) => {
    setDir(1);
    setAlbum(d);
  };

  const inAlbum = album !== null;
  const title = inAlbum ? albumName(album) : tab === 'photos' ? '写真' : 'アルバム';

  return (
    <div className="gal">
      <header className="gal-top">
        {inAlbum && (
          <button type="button" className="icon-btn" aria-label="アルバム一覧に戻る" onClick={() => setAlbum(null)}>
            <Icon name="arrow_back" />
          </button>
        )}
        <h1 className="gal-title">{title}</h1>
        <button type="button" className="icon-btn" aria-label="写真・動画を追加" onClick={() => input.current?.click()}>
          <Icon name="add_photo_alternate" />
        </button>
        <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={e => {
          if (e.target.files) upload(e.target.files);
          e.target.value = '';
        }} />
      </header>

      {!inAlbum && (
        <div className="gal-tabs" role="tablist">
          {(['photos', 'albums'] as const).map(t => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={`gal-tab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
              {t === 'photos' ? '写真' : 'アルバム'}
            </button>
          ))}
        </div>
      )}

      {!inAlbum && tab === 'photos' && (
        <div className="gal-filters" role="group" aria-label="絞り込み">
          {FILTERS.map(f => (
            <button key={f.id} type="button" className={`gal-chip ${filter === f.id ? 'on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={inAlbum ? `album-${album}` : `${tab}-${filter}`}
          className="gal-body"
          initial={{ opacity: 0, x: dir * 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DUR.short, ease: EASE.decelerate }}
        >
          {inAlbum ? (
            albumFiles.length ? <Grid files={albumFiles} onOpen={open} /> : <p className="gal-empty">このアルバムは空です</p>
          ) : tab === 'photos' ? (
            shown.length ? (
              <Grid files={shown} onOpen={open} />
            ) : (
              <div className="gal-empty-box">
                <Icon name="photo_library" size={48} />
                <p>{media.length ? 'この条件の写真・動画はありません' : '写真や動画を追加すると、ここに表示されます'}</p>
                <button type="button" className="gal-cta" onClick={() => input.current?.click()}>
                  <Icon name="upload" size={18} />
                  追加する
                </button>
              </div>
            )
          ) : albums.length ? (
            <div className="gal-albums">
              {albums.map(([d, files]) => (
                <AlbumCard key={d} dir={d} files={files} onOpen={() => openAlbum(d)} />
              ))}
            </div>
          ) : (
            <p className="gal-empty">アルバムはまだありません</p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
