import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'motion/react';
import { useUi } from '../state/UiContext';
import { getMedia, setMedia, stopMedia, useMedia, useSyncedVideo } from '../lib/media';
import { Icon } from './Controls';

const MIN_W = 120;
const ratio = 9 / 16;
const maxW = () => Math.max(MIN_W, Math.min(420, window.innerWidth - 24));
const clampW = (w: number) => Math.round(Math.min(maxW(), Math.max(MIN_W, w)));

/** アプリを離れても、再生中の動画を小窓で続けて表示する（ドラッグ移動・ピンチ/つまみで大きさ変更） */
function PipBody() {
  const m = useMedia();
  const { openApp, notify } = useUi();
  const v = useRef<HTMLVideoElement>(null);
  const owner = useSyncedVideo(v, true, m.url);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; w: number } | null>(null);
  const grip = useRef<{ x: number; w: number } | null>(null);
  // ピンチや角のつまみ操作の直後は、タップ（＝アプリで開く）扱いにしない
  const busy = useRef(false);

  const w = m.pipW;
  const h = Math.round(w * ratio);

  const expand = () => {
    if (m.fileId) openApp('videoplayer', undefined, m.fileId);
  };
  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => notify('再生できませんでした'));
    else el.pause();
  };
  const resize = (next: number) => setMedia({ pipW: clampW(next) });

  // 2本指でピンチして拡大縮小
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, w: getMedia().pipW };
      busy.current = true;
    }
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pts.current.size >= 2) {
      const [a, b] = [...pts.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      resize(pinch.current.w * (d / pinch.current.dist));
    }
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pts.current.delete(e.pointerId);
    if (pts.current.size < 2) pinch.current = null;
    if (busy.current && pts.current.size === 0) window.setTimeout(() => (busy.current = false), 300);
  };

  // 左下の角のつまみ: 左下へ引くと大きく、右上へ押すと小さく
  const gripDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, w: getMedia().pipW };
    busy.current = true;
  };
  const gripMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!grip.current) return;
    e.stopPropagation();
    resize(grip.current.w + (grip.current.x - e.clientX));
  };
  const gripUp = (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    grip.current = null;
    window.setTimeout(() => (busy.current = false), 300);
  };

  useEffect(() => {
    // 画面の回転などで大きすぎる場合は収める
    if (getMedia().pipW > maxW()) resize(maxW());
  }, []);

  return (
    <motion.div
      className="pip"
      role="region"
      aria-label={`小窓で再生中: ${m.name}`}
      drag
      dragMomentum={false}
      dragElastic={0.04}
      dragConstraints={{ left: -(window.innerWidth - w - 24), right: 0, top: -(window.innerHeight - h - 200), bottom: 0 }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      style={{ width: w, height: h }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <video
        ref={v}
        src={m.url ?? undefined}
        playsInline
        muted={m.muted}
        onPlay={() => owner.current && setMedia({ playing: true })}
        onPause={() => owner.current && setMedia({ playing: false })}
        onTimeUpdate={() => owner.current && setMedia({ time: v.current?.currentTime ?? 0 })}
        onLoadedMetadata={() => setMedia({ dur: v.current?.duration ?? 0 })}
        onEnded={() => owner.current && setMedia({ playing: false })}
        onClick={() => {
          if (!busy.current) expand();
        }}
      />
      <div className="pip-bar">
        <button type="button" className="pip-btn" aria-label={m.playing ? '一時停止' : '再生'} onClick={e => { e.stopPropagation(); toggle(); }}>
          <Icon name={m.playing ? 'pause' : 'play_arrow'} size={20} />
        </button>
        <button type="button" className="pip-btn" aria-label="小さくする" onClick={e => { e.stopPropagation(); resize(w - 32); }}>
          <Icon name="remove" size={18} />
        </button>
        <button type="button" className="pip-btn" aria-label="大きくする" onClick={e => { e.stopPropagation(); resize(w + 32); }}>
          <Icon name="add" size={18} />
        </button>
        <button type="button" className="pip-btn" aria-label="アプリで開く" onClick={e => { e.stopPropagation(); expand(); }}>
          <Icon name="open_in_full" size={18} />
        </button>
        <button type="button" className="pip-btn" aria-label="小窓を閉じる" onClick={e => { e.stopPropagation(); stopMedia(); }}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <span
        className="pip-grip"
        role="slider"
        aria-label="小窓の大きさ"
        aria-valuenow={w}
        onPointerDown={gripDown}
        onPointerMove={gripMove}
        onPointerUp={gripUp}
        onPointerCancel={gripUp}
      >
        <Icon name="south_west" size={14} />
      </span>
    </motion.div>
  );
}

/** 動画ビューアが表示中でなく、小窓表示が有効なときだけ出す */
export function MiniPlayer() {
  const m = useMedia();
  const { appOpen, appId } = useUi();
  const viewerActive = appOpen && appId === 'videoplayer';
  if (!m.url || !m.pip || viewerActive) return null;
  return <PipBody />;
}

/** 動画アプリを開いたら小窓を解除し、閉じて再生中なら小窓を表示する */
export function MediaSync() {
  const { appOpen, appId } = useUi();
  const viewerActive = appOpen && appId === 'videoplayer';
  const prev = useRef(viewerActive);
  useEffect(() => {
    if (viewerActive) setMedia({ pip: false });
    else if (prev.current && getMedia().playing) setMedia({ pip: true });
    prev.current = viewerActive;
  }, [viewerActive]);
  return null;
}
