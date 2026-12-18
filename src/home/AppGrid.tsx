import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { appById, installedOrdered, useAppState } from '../state/AppStateContext';
import { useUi, type Origin } from '../state/UiContext';
import { AppIcon, Icon } from '../components/Controls';
import { isLow } from '../lib/perf';
import { enter } from '../lib/motion';
import { AppActionSheet } from '../sheets/Sheets';
import type { AppDef } from '../types';

const ROWS = 5;
const colsFor = (w: number) => (w >= 600 ? 6 : 4);

interface TileProps {
  app: AppDef;
  index: number;
  pageStart: boolean;
  editing: boolean;
  over: boolean;
  onActivate: (app: AppDef, origin: Origin) => void;
  onHold: (app: AppDef) => void;
  onDragMove: (id: string, e: PointerEvent) => void;
  onDragEnd: (id: string) => void;
}

function Tile({ app, index, pageStart, editing, over, onActivate, onHold, onDragMove, onDragEnd }: TileProps) {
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
      className={`tile ${over ? 'over' : ''} ${editing ? 'editing' : ''} ${pageStart ? 'page-start' : ''}`}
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

export function AppGrid({ editing }: { editing: boolean }) {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet } = useUi();
  const [overId, setOverId] = useState<string | null>(null);
  const [cols, setCols] = useState(() => colsFor(window.innerWidth));
  const [page, setPage] = useState(0);
  const pagerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => setCols(colsFor(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const ids = installedOrdered(state);
  const apps = ids.map(id => appById(state, id)).filter((a): a is AppDef => a !== undefined);
  const perPage = cols * ROWS;
  const pageCount = Math.max(1, Math.ceil(apps.length / perPage));

  const dragMove = (id: string, e: PointerEvent) => {
    const hit = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map(el => (el as HTMLElement).closest<HTMLElement>('[data-app-id]'))
      .find((el): el is HTMLElement => el !== null && el.dataset.appId !== id);
    setOverId(hit?.dataset.appId ?? null);
  };

  const dragEnd = (id: string) => {
    if (overId && overId !== id) {
      const next = [...ids];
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

  const onScroll = () => {
    const el = pagerRef.current;
    if (el && el.clientWidth) setPage(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goTo = (i: number) => {
    const el = pagerRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="apps-wrap">
      <div
        ref={pagerRef}
        className="apps"
        style={{ '--cols': cols, '--rows': ROWS } as CSSProperties}
        onScroll={onScroll}
        aria-label="アプリ一覧（横にスワイプ）"
      >
        <AnimatePresence mode="popLayout">
          {apps.map((app, index) => (
            <Tile
              key={app.id}
              app={app}
              index={index}
              pageStart={index % perPage === 0}
              editing={editing}
              over={overId === app.id}
              onActivate={activate}
              onHold={a => openSheet(<AppActionSheet id={a.id} />)}
              onDragMove={dragMove}
              onDragEnd={dragEnd}
            />
          ))}
        </AnimatePresence>
      </div>
      {apps.length === 0 && <p className="empty">アプリがありません</p>}
      {pageCount > 1 && (
        <div className="pager-dots" aria-label="ページ">
          {Array.from({ length: pageCount }, (_, i) => (
            <button key={i} type="button" className={i === page ? 'on' : ''} aria-label={`${i + 1} ページ目`} aria-current={i === page} onClick={() => goTo(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
