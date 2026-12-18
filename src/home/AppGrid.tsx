import { useRef, useState, type CSSProperties, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi, type Origin } from '../state/UiContext';
import { AppIcon, Icon } from '../components/Controls';
import { isLow } from '../lib/perf';
import { enter } from '../lib/motion';
import { TILE_H, ROW_GAP } from '../lib/layout';
import { AppActionSheet } from '../sheets/Sheets';
import type { AppDef } from '../types';

interface TileProps {
  app: AppDef;
  index: number;
  editing: boolean;
  over: boolean;
  onActivate: (app: AppDef, origin: Origin) => void;
  onHold: (app: AppDef) => void;
  onDragMove: (id: string, e: PointerEvent) => void;
  onDragEnd: (id: string) => void;
}

function Tile({ app, index, editing, over, onActivate, onHold, onDragMove, onDragEnd }: TileProps) {
  const timer = useRef(0);
  const held = useRef(false);
  const clear = () => window.clearTimeout(timer.current);
  const wiggle = editing && !isLow();

  return (
    <motion.button
      type="button"
      layout
      data-app-id={app.id}
      aria-label={app.name}
      className={`tile ${over ? 'over' : ''} ${editing ? 'editing' : ''}`}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1, y: 0, rotate: wiggle ? [-1.6, 1.6, -1.6] : 0 }}
      exit={{ opacity: 0, scale: 0.5 }}
      transition={{
        ...enter,
        delay: Math.min(index * 0.02, 0.24),
        rotate: wiggle ? { duration: 0.36, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: (index % 4) * 0.05 } : { duration: 0.2 },
      }}
      whileTap={editing ? undefined : { scale: 0.92 }}
      drag={editing}
      dragSnapToOrigin
      dragElastic={0.2}
      whileDrag={{ scale: 1.12, zIndex: 20 }}
      onDrag={e => onDragMove(app.id, e as PointerEvent)}
      onDragEnd={() => onDragEnd(app.id)}
      onPointerDown={() => {
        if (editing) return;
        held.current = false;
        timer.current = window.setTimeout(() => {
          held.current = true;
          navigator.vibrate?.(14);
          onHold(app);
        }, 480);
      }}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onContextMenu={e => {
        e.preventDefault();
        clear();
        if (!editing) onHold(app);
      }}
      onClick={e => {
        if (editing || held.current) {
          held.current = false;
          return;
        }
        onActivate(app, { x: e.clientX, y: e.clientY });
      }}
    >
      <AppIcon icon={app.icon} color={app.color} />
      <span className="label">{app.name}</span>
      {editing && (
        <span className="tile-badge">
          <Icon name="drag_indicator" size={14} />
        </span>
      )}
    </motion.button>
  );
}

interface AppPagesProps {
  apps: AppDef[];
  editing: boolean;
  cols: number;
  rows: number;
  widgetPageCount: number;
  pagerRef: RefObject<HTMLDivElement>;
}

export function AppPages({ apps, editing, cols, rows, widgetPageCount, pagerRef }: AppPagesProps) {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet } = useUi();
  const [overId, setOverId] = useState<string | null>(null);
  const [overPage, setOverPage] = useState<number | null>(null);
  const [overFirst, setOverFirst] = useState(false);
  const edgeAt = useRef(0);
  const perPage = cols * rows;
  const pages: AppDef[][] = [];
  for (let i = 0; i < apps.length; i += perPage) pages.push(apps.slice(i, i + perPage));
  if (!pages.length) pages.push([]);

  const dragMove = (id: string, e: PointerEvent) => {
    const els = document.elementsFromPoint(e.clientX, e.clientY);
    const tile = els
      .map(el => (el as Element).closest<HTMLElement>('[data-app-id]'))
      .find((el): el is HTMLElement => el !== null && el.dataset.appId !== id);
    const dot = els
      .map(el => (el as Element).closest<HTMLElement>('[data-page-dot]'))
      .find((el): el is HTMLElement => el !== null);
    const dotIndex = dot ? Number(dot.dataset.pageDot) : null;
    const firstHit = els.some(el => (el as Element).closest('[data-first]') !== null);
    const first = !tile && (firstHit || dotIndex === 0);
    setOverId(tile?.dataset.appId ?? null);
    setOverFirst(first);
    const target = !tile && !first && dotIndex !== null && dotIndex >= widgetPageCount ? dotIndex - widgetPageCount : null;
    setOverPage(target);

    const pager = pagerRef.current;
    if (!pager || !pager.clientWidth) return;
    const rect = pager.getBoundingClientRect();
    const now = Date.now();
    const nearLeft = e.clientX < rect.left + 28;
    const nearRight = e.clientX > rect.right - 28;
    if (now - edgeAt.current > 700 && (nearLeft || nearRight)) {
      const cur = Math.round(pager.scrollLeft / pager.clientWidth);
      const next = Math.max(0, Math.min(pager.children.length - 1, cur + (nearLeft ? -1 : 1)));
      pager.scrollTo({ left: next * pager.clientWidth, behavior: 'smooth' });
      edgeAt.current = now;
    }
  };

  const dragEnd = (id: string) => {
    const ids = apps.map(a => a.id);
    const from = ids.indexOf(id);
    if (overId && overId !== id) {
      const to = ids.indexOf(overId);
      if (from >= 0 && to >= 0) {
        const next = [...ids];
        next.splice(from, 1);
        next.splice(to, 0, id);
        dispatch({ type: 'setAppOrder', order: next });
      }
    } else if (overFirst) {
      if (!state.page0Apps.includes(id)) dispatch({ type: 'addPage0App', id });
    } else if (overPage !== null && from >= 0) {
      const to = Math.min(overPage * perPage, ids.length - 1);
      if (to !== from) {
        const next = [...ids];
        next.splice(from, 1);
        next.splice(from < to ? to - 1 : to, 0, id);
        dispatch({ type: 'setAppOrder', order: next });
      }
    }
    setOverId(null);
    setOverPage(null);
    setOverFirst(false);
  };

  const activate = (app: AppDef, o: Origin) => {
    if (app.url) {
      window.open(app.url, '_blank', 'noopener');
      return;
    }
    openApp(app.id, o);
  };

  return (
    <>
      {pages.map((list, pi) => (
        <section
          key={pi}
          className="page page-apps"
          style={{ '--cols': cols, '--rows': rows, '--tile-h': `${TILE_H}px`, '--row-gap': `${ROW_GAP}px` } as CSSProperties}
          aria-label={`アプリ ${pi + 1} ページ目`}
        >
          <AnimatePresence mode="popLayout">
            {list.map((app, index) => (
              <Tile
                key={app.id}
                app={app}
                index={index}
                editing={editing}
                over={overId === app.id}
                onActivate={activate}
                onHold={a => openSheet(<AppActionSheet id={a.id} />)}
                onDragMove={dragMove}
                onDragEnd={dragEnd}
              />
            ))}
          </AnimatePresence>
          {apps.length === 0 && pi === 0 && <p className="empty">アプリがありません</p>}
        </section>
      ))}
    </>
  );
}
