import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon, IconButton } from '../components/Controls';
import { Slider } from '../components/Forms';
import { fileBlob, readText } from '../lib/files';
import { loadMedia, setMedia, useMedia, useSyncedVideo } from '../lib/media';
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
  const [chrome, setChrome] = useState(true);
  useEffect(() => {
    setZoom(1);
    setRot(0);
  }, [file?.id]);
  if (!file) return <Missing text="画像が選ばれていません" />;
  const idx = list.findIndex(f => f.id === file.id);
  const go = (d: number) => {
    if (list.length < 2) return;
    const n = list[(idx + d + list.length) % list.length];
    if (n) openApp('imageviewer', undefined, n.id);
  };
  return (
    <div className={`gv gv-image ${chrome ? '' : 'hide-ui'}`}>
      <div className="gv-stage" onClick={() => setChrome(c => !c)}>
        {url ? (
          <motion.img
            src={url}
            alt={file.name}
            draggable={false}
            drag={zoom > 1 ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1);
              else if (info.offset.x > 60) go(-1);
            }}
            animate={{ scale: zoom, rotate: rot }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <p className="gv-msg">読み込み中…</p>
        )}
      </div>
      <header className="gv-top">
        <span className="gv-name">{file.name}</span>
        <IconButton icon="zoom_out" label="縮小" onClick={() => setZoom(z => Math.max(1, z - 0.5))} />
        <IconButton icon="zoom_in" label="拡大" onClick={() => setZoom(z => Math.min(4, z + 0.5))} />
        <IconButton icon="rotate_right" label="回転" onClick={() => setRot(r => r + 90)} />
      </header>
      {list.length > 1 && (
        <footer className="gv-bottom">
          <IconButton icon="chevron_left" label="前の画像" onClick={() => go(-1)} />
          <span className="gv-count">{idx + 1} / {list.length}</span>
          <IconButton icon="chevron_right" label="次の画像" onClick={() => go(1)} />
        </footer>
      )}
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
  const { openApp, closeApp, appId, appOpen } = useUi();
  const m = useMedia();
  const active = appOpen && appId === 'videoplayer';
  const video = useRef<HTMLVideoElement>(null);
  const owner = useSyncedVideo(video, active, m.url);
  const hideTimer = useRef(0);
  const [ui, setUi] = useState(true);

  // この画面が表示されたら、そのファイルを読み込む（再生中の動画と同じなら続きから）
  useEffect(() => {
    if (active && file) void loadMedia(file);
  }, [active, m.fileId, file?.id, file?.blobId, file?.content]);

  useEffect(() => {
    setUi(true);
  }, [file?.id]);

  // 再生中はコントロールを数秒後に隠す（Googleフォトの動画表示と同じ挙動）
  useEffect(() => {
    window.clearTimeout(hideTimer.current);
    if (m.playing && ui) hideTimer.current = window.setTimeout(() => setUi(false), 2500);
    return () => window.clearTimeout(hideTimer.current);
  }, [m.playing, ui, m.time]);

  if (!file) return <Missing text="動画が選ばれていません" />;
  const idx = list.findIndex(f => f.id === file.id);
  const go = (d: number) => {
    if (list.length < 2) return;
    const n = list[(idx + d + list.length) % list.length];
    if (n) openApp('videoplayer', undefined, n.id);
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const seek = (t: number) => {
    if (video.current) video.current.currentTime = t;
    setMedia({ time: t });
  };
  const pct = m.dur ? Math.min(100, (m.time / m.dur) * 100) : 0;
  const playing = m.playing;

  return (
    <div className={`gv gv-video ${ui ? '' : 'hide-ui'}`}>
      <div className="gv-stage" onClick={() => setUi(u => !u)}>
        <video
          ref={video}
          src={m.url ?? undefined}
          playsInline
          muted={m.muted}
          onPlay={() => owner.current && setMedia({ playing: true })}
          onPause={() => owner.current && setMedia({ playing: false })}
          onTimeUpdate={() => owner.current && setMedia({ time: video.current?.currentTime ?? 0 })}
          onLoadedMetadata={() => setMedia({ dur: video.current?.duration ?? 0 })}
          onEnded={() => {
            if (owner.current) setMedia({ playing: false });
            go(1);
          }}
        />
        <button
          type="button"
          className="gv-center"
          aria-label={playing ? '一時停止' : '再生'}
          onClick={e => {
            e.stopPropagation();
            toggle();
          }}
        >
          <Icon name={playing ? 'pause' : 'play_arrow'} size={40} />
        </button>
      </div>

      <header className="gv-top">
        <span className="gv-name">{file.name}</span>
        {list.length > 1 && <span className="gv-count">{idx + 1} / {list.length}</span>}
      </header>

      <footer className="gv-bottom gv-controls" onClick={e => e.stopPropagation()}>
        <div className="gv-timeline">
          <span className="gv-time">{fmtTime(m.time)}</span>
          <input
            type="range"
            className="gv-scrub"
            aria-label="再生位置"
            min={0}
            max={m.dur || 1}
            step={0.1}
            value={Math.min(m.time, m.dur || 1)}
            style={{ '--p': `${pct}%` } as CSSProperties}
            onChange={e => seek(Number(e.target.value))}
          />
          <span className="gv-time">{fmtTime(m.dur)}</span>
        </div>
        <div className="gv-row">
          <IconButton icon={m.muted ? 'volume_off' : 'volume_up'} label={m.muted ? '音声をオン' : '消音'} onClick={() => setMedia({ muted: !m.muted })} />
          <IconButton icon="skip_previous" label="前の動画" onClick={() => go(-1)} />
          <IconButton icon="replay_10" label="10秒戻る" onClick={() => seek(Math.max(0, m.time - 10))} />
          <IconButton icon="forward_10" label="10秒進む" onClick={() => seek(Math.min(m.dur, m.time + 10))} />
          <IconButton icon="skip_next" label="次の動画" onClick={() => go(1)} />
          <IconButton
            icon="picture_in_picture_alt"
            label="小窓で再生"
            onClick={() => {
              setMedia({ pip: true });
              closeApp();
            }}
          />
          <IconButton icon="fullscreen" label="全画面" onClick={() => video.current?.requestFullscreen?.()} />
        </div>
      </footer>
    </div>
  );
}

const ZOOMS = [1, 1.5, 2, 3];

/** 1ページ分の描画。画面付近に来たときだけ描画して、長い PDF でも軽く動く */
function PdfPageCanvas({ doc, num, cssW, cssH }: { doc: PDFDocumentProxy; num: number; cssW: number; cssH: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => entries.forEach(en => en.isIntersecting && setNear(true)), { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    if (!near || !cv || cssW <= 0) return;
    let task: RenderTask | null = null;
    let alive = true;
    doc.getPage(num).then(p => {
      if (!alive) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const base = p.getViewport({ scale: 1 });
      const vp = p.getViewport({ scale: cssW / base.width });
      cv.width = Math.floor(vp.width * dpr);
      cv.height = Math.floor(vp.height * dpr);
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      task = p.render({ canvasContext: ctx, viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] });
      task.promise.catch(() => {});
    });
    return () => {
      alive = false;
      task?.cancel();
    };
  }, [near, doc, num, cssW]);

  return (
    <div ref={wrap} className="pdfv-page" data-num={num} style={{ width: cssW, height: cssH }}>
      <canvas ref={canvas} style={{ width: cssW, height: cssH }} aria-label={`${num}ページ`} />
      {!near && <span className="pdfv-ph">{num}</span>}
    </div>
  );
}

export function PdfViewer() {
  const file = useParamFile('pdfviewer');
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [ratios, setRatios] = useState<number[]>([]);
  const [zoomIdx, setZoomIdx] = useState(0);
  const [cur, setCur] = useState(1);
  const [width, setWidth] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  // PDF.js は重いので必要になったときだけ読み込む
  useEffect(() => {
    if (!file) return;
    let alive = true;
    let loaded: PDFDocumentProxy | null = null;
    setStatus('loading');
    setDoc(null);
    setRatios([]);
    setCur(1);
    setZoomIdx(0);
    (async () => {
      try {
        const blob = await fileBlob(file);
        if (!blob) throw new Error('no file');
        const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const d = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        if (!alive) {
          d.destroy();
          return;
        }
        loaded = d;
        const rs: number[] = [];
        for (let i = 1; i <= d.numPages; i++) {
          const p = await d.getPage(i);
          const v = p.getViewport({ scale: 1 });
          rs.push(v.height / v.width);
        }
        if (!alive) return;
        setRatios(rs);
        setDoc(d);
        setStatus('ready');
      } catch {
        if (alive) setStatus('error');
      }
    })();
    return () => {
      alive = false;
      loaded?.destroy();
    };
  }, [file?.id, file?.blobId, file?.content]);

  // 表示幅を計測（回転・ウィンドウ変更にも追従）
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(0, el.clientWidth - 24));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [status]);

  if (!file) return <Missing text="PDFが選ばれていません" />;
  const zoom = ZOOMS[zoomIdx];
  const cssW = Math.round(width * zoom);
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const mid = el.scrollTop + el.clientHeight * 0.3;
    const pages = Array.from(el.querySelectorAll<HTMLElement>('.pdfv-page'));
    const hit = pages.find(p => p.offsetTop + p.offsetHeight > mid) ?? pages[pages.length - 1];
    if (hit) setCur(Number(hit.dataset.num));
  };
  const jump = (n: number) => {
    const el = scroller.current;
    const target = el?.querySelector<HTMLElement>(`.pdfv-page[data-num="${n}"]`);
    if (el && target) el.scrollTo({ top: target.offsetTop - 12, behavior: 'smooth' });
  };

  return (
    <div className="pdfv">
      <header className="pdfv-top">
        <span className="pdfv-name">{file.name}</span>
        {doc && <span className="pdfv-count">{cur} / {doc.numPages}</span>}
        <IconButton icon="zoom_out" label="縮小" onClick={() => setZoomIdx(i => Math.max(0, i - 1))} />
        <IconButton icon="zoom_in" label="拡大" onClick={() => setZoomIdx(i => Math.min(ZOOMS.length - 1, i + 1))} />
      </header>

      <div ref={scroller} className="pdfv-scroll" onScroll={onScroll}>
        {status === 'loading' && <p className="pdfv-msg">読み込み中…</p>}
        {status === 'error' && <p className="pdfv-msg">このPDFを表示できませんでした。ファイルが壊れていないか確認してください。</p>}
        {status === 'ready' && doc && (
          <div className="pdfv-pages" style={{ width: Math.max(cssW + 24, 0) }}>
            {ratios.map((r, i) => (
              <PdfPageCanvas key={`${file.id}-${i + 1}`} doc={doc} num={i + 1} cssW={cssW} cssH={Math.round(cssW * r)} />
            ))}
          </div>
        )}
      </div>

      {doc && doc.numPages > 1 && (
        <footer className="pdfv-bottom">
          <IconButton icon="first_page" label="最初のページ" onClick={() => jump(1)} />
          <IconButton icon="chevron_left" label="前のページ" onClick={() => jump(Math.max(1, cur - 1))} />
          <span className="pdfv-count">{zoom === 1 ? '幅に合わせて表示' : `${Math.round(zoom * 100)}%`}</span>
          <IconButton icon="chevron_right" label="次のページ" onClick={() => jump(Math.min(doc.numPages, cur + 1))} />
          <IconButton icon="last_page" label="最後のページ" onClick={() => jump(doc.numPages)} />
        </footer>
      )}
    </div>
  );
}
