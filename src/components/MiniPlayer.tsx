import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useUi } from '../state/UiContext';
import { getMedia, setMedia, stopMedia, useMedia, useSyncedVideo } from '../lib/media';
import { Icon } from './Controls';

const PIP_W = 184;
const PIP_H = 104;

/** アプリを離れても、再生中の動画を小窓で続けて表示する（ドラッグで移動可能） */
function PipBody() {
  const m = useMedia();
  const { openApp, notify } = useUi();
  const v = useRef<HTMLVideoElement>(null);
  const owner = useSyncedVideo(v, true, m.url);

  const expand = () => {
    if (m.fileId) openApp('videoplayer', undefined, m.fileId);
  };
  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => notify('再生できませんでした'));
    else el.pause();
  };

  const vw = typeof window === 'undefined' ? 390 : window.innerWidth;
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight;

  return (
    <motion.div
      className="pip"
      role="region"
      aria-label={`小窓で再生中: ${m.name}`}
      drag
      dragMomentum={false}
      dragElastic={0.04}
      dragConstraints={{ left: -(vw - PIP_W - 24), right: 0, top: -(vh - PIP_H - 200), bottom: 0 }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      style={{ width: PIP_W, height: PIP_H }}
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
        onClick={expand}
      />
      <div className="pip-bar">
        <button type="button" className="pip-btn" aria-label={m.playing ? '一時停止' : '再生'} onClick={e => { e.stopPropagation(); toggle(); }}>
          <Icon name={m.playing ? 'pause' : 'play_arrow'} size={20} />
        </button>
        <button type="button" className="pip-btn" aria-label="アプリで開く" onClick={e => { e.stopPropagation(); expand(); }}>
          <Icon name="open_in_full" size={18} />
        </button>
        <button type="button" className="pip-btn" aria-label="小窓を閉じる" onClick={e => { e.stopPropagation(); stopMedia(); }}>
          <Icon name="close" size={18} />
        </button>
      </div>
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
