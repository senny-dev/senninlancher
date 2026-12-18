import { useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi, type Origin } from '../state/UiContext';
import { AppIcon, Icon } from '../components/Controls';
import { isLow } from '../lib/perf';
import { enter } from '../lib/motion';
import { AppActionSheet } from '../sheets/Sheets';
import type { AppDef } from '../types';

export const TILE_H = 104;
export const ROW_GAP = 12;
export const colsFor = (w: number) => (w >= 600 ? 6 : 4);
export const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
}

export function AppPages({ apps, editing, cols, rows }: AppPagesProps) {
  const { dispatch } = useAppState();
  const { openApp, openSheet } = useUi();
  const [overId, setOverId] = useState<string | null>(null);
  const perPage = cols * rows;
  const pages: AppDef[][] = [];
  for (let i = 0; i < apps.length; i += perPage) pages.push(apps.slice(i, i + perPage));
  if (!pages.length) pages.push([]);

  const dragMove = (id: string, e: PointerEvent) => {
    const hit = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map(el => (el as HTMLElement).closest<HTMLElement>('[data-app-id]'))
      .find((el): el is HTMLElement => el !== null && el.dataset.appId !== id);
    setOverId(hit?.dataset.appId ?? null);
  };

  const dragEnd = (id: string) => {
    if (overId && overId !== id) {
      const next = apps.map(a => a.id);
      const from = next.indexOf(id);
      const to = next.indexOf(overId);
      next.splice(from, 1);
      next.splice(to, 0, id);
      dispatch({ type: 'setAppOrder', order: next });
    }
    setOverId(null);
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
