import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon, IconButton } from '../components/Controls';
import { Slider } from '../components/Forms';
import { fileBlob, readText } from '../lib/files';
import type { AppFile, FileKind } from '../types';

function useParamFile(appId: string): AppFile | undefined {
  const { state } = useAppState();
  const { params } = useUi();
  const id = params[appId];
  return state.files.find(f => f.id === id);
}

function useSiblings(file: AppFile | undefined, kinds: FileKind[]): AppFile[] {
  const { state } = useAppState();
  if (!file) return [];
  return state.files
    .filter(f => f.dir === file.dir && kinds.includes(f.kind))
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'));
}

function useBlobUrl(file: AppFile | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    let alive = true;
    let u: string | null = null;
    fileBlob(file).then(b => {
      if (b && alive) {
        u = URL.createObjectURL(b);
        setUrl(u);
      }
    });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [file?.id, file?.blobId, file?.content]);
  return url;
}

const fmtTime = (s: number) => {
  if (!Number.isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

function Missing({ text }: { text: string }) {
  return <p className="empty">{text}</p>;
}

export function ImageViewer() {
  const file = useParamFile('imageviewer');
  const list = useSiblings(file, ['image']);
  const { openApp } = useUi();
  const url = useBlobUrl(file);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  useEffect(() => {
    setZoom(1);
    setRot(0);
  }, [file?.id]);
  if (!file) return <Missing text="画像が選ばれていません" />;
  const idx = list.findIndex(f => f.id === file.id);
  const go = (d: number) => {
    const n = list[(idx + d + list.length) % list.length];
    if (n) openApp('imageviewer', undefined, n.id);
  };
  return (
    <div className="viewer">
      <div className="viewer-stage">
        {url ? <img src={url} alt={file.name} style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }} /> : <p className="empty">読み込み中…</p>}
      </div>
      <div className="viewer-bar">
        <IconButton icon="chevron_left" label="前の画像" onClick={() => go(-1)} />
        <span className="viewer-name">{file.name}</span>
        <IconButton icon="remove" label="縮小" onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} />
        <IconButton icon="add" label="拡大" onClick={() => setZoom(z => Math.min(4, z + 0.25))} />
        <IconButton icon="rotate_right" label="回転" onClick={() => setRot(r => r + 90)} />
        <IconButton icon="chevron_right" label="次の画像" onClick={() => go(1)} />
      </div>
    </div>
  );
}

export function TextViewer() {
  const file = useParamFile('textviewer');
  const { openApp } = useUi();
  const [text, setText] = useState('');
  useEffect(() => {
    if (!file) return;
    let alive = true;
    readText(file).then(t => alive && setText(t));
    return () => {
      alive = false;
    };
  }, [file?.id, file?.content, file?.blobId]);
  if (!file) return <Missing text="ファイルが選ばれていません" />;
  return (
    <div className="viewer text-viewer">
      <div className="viewer-bar static">
        <span className="viewer-name">{file.name}</span>
        <IconButton icon="edit" label="編集" onClick={() => openApp('studio', undefined, file.id)} />
      </div>
      <pre className="text-body">{text}</pre>
    </div>
  );
}

export function MusicPlayer() {
  const file = useParamFile('musicplayer');
  const list = useSiblings(file, ['audio']);
  const { openApp } = useUi();
  const url = useBlobUrl(file);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  useEffect(() => {
    const a = audio.current;
    if (!a || !url) return;
    a.play().catch(() => setPlaying(false));
  }, [url]);
  if (!file) return <Missing text="曲が選ばれていません" />;
  const idx = list.findIndex(f => f.id === file.id);
  const go = (d: number) => {
    const n = list[(idx + d + list.length) % list.length];
    if (n) openApp('musicplayer', undefined, n.id);
  };
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };
  return (
    <div className="player">
      <div className="player-art">
        <Icon name="music_note" size={72} />
      </div>
      <b className="player-title">{file.name}</b>
      <small className="sub">{idx + 1} / {list.length}</small>
      <audio
        ref={audio}
        src={url ?? undefined}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={() => setTime(audio.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDur(audio.current?.duration ?? 0)}
        onEnded={() => go(1)}
      />
      <Slider label="再生位置" value={time} min={0} max={dur || 1} step={0.5} onChange={v => {
        if (audio.current) audio.current.currentTime = v;
        setTime(v);
      }} />
      <div className="player-times">
        <span>{fmtTime(time)}</span>
        <span>{fmtTime(dur)}</span>
      </div>
      <div className="player-controls">
        <IconButton icon="skip_previous" label="前の曲" onClick={() => go(-1)} />
        <button type="button" className="play-btn" aria-label={playing ? '一時停止' : '再生'} onClick={toggle}>
          <Icon name={playing ? 'pause' : 'play_arrow'} size={36} />
        </button>
        <IconButton icon="skip_next" label="次の曲" onClick={() => go(1)} />
      </div>
    </div>
  );
}

export function VideoPlayer() {
  const file = useParamFile('videoplayer');
  const list = useSiblings(file, ['video']);
  const { openApp } = useUi();
  const url = useBlobUrl(file);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  if (!file) return <Missing text="動画が選ばれていません" />;
  const idx = list.findIndex(f => f.id === file.id);
  const go = (d: number) => {
    const n = list[(idx + d + list.length) % list.length];
    if (n) openApp('videoplayer', undefined, n.id);
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  return (
    <div className="viewer video-viewer">
      <div className="viewer-stage" onClick={toggle}>
        {url && (
          <video
            ref={video}
            src={url}
            playsInline
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={() => setTime(video.current?.currentTime ?? 0)}
            onLoadedMetadata={() => setDur(video.current?.duration ?? 0)}
            onEnded={() => go(1)}
          />
        )}
      </div>
      <div className="player-times">
        <span>{fmtTime(time)}</span>
        <span className="viewer-name">{file.name}</span>
        <span>{fmtTime(dur)}</span>
      </div>
      <Slider label="再生位置" value={time} min={0} max={dur || 1} step={0.5} onChange={v => {
        if (video.current) video.current.currentTime = v;
        setTime(v);
      }} />
      <div className="player-controls">
        <IconButton icon="skip_previous" label="前の動画" onClick={() => go(-1)} />
        <IconButton icon={playing ? 'pause' : 'play_arrow'} label={playing ? '一時停止' : '再生'} onClick={toggle} />
        <IconButton icon="skip_next" label="次の動画" onClick={() => go(1)} />
        <IconButton icon="fullscreen" label="全画面" onClick={() => video.current?.requestFullscreen?.()} />
      </div>
    </div>
  );
}

export function PdfViewer() {
  const file = useParamFile('pdfviewer');
  const url = useBlobUrl(file);
  if (!file) return <Missing text="PDFが選ばれていません" />;
  return (
    <div className="viewer pdf-viewer">
      <div className="viewer-bar static">
        <span className="viewer-name">{file.name}</span>
      </div>
      {url ? <iframe className="pdf-frame" title={file.name} src={url} /> : <p className="empty">読み込み中…</p>}
    </div>
  );
}
