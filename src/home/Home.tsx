import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { appById, installedOrdered, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { useNow } from '../lib/hooks';
import { timeLabel } from '../lib/format';
import { Icon, IconButton } from '../components/Controls';
import { AddShortcutSheet, ThemeSheet, WidgetPickerSheet } from '../sheets/Sheets';
import { CalendarSheet } from '../sheets/CalendarSheet';
import { AppPages, ROW_GAP, TILE_H, clampN, colsFor } from './AppGrid';
import { WidgetBoard } from './WidgetBoard';
import type { AppDef } from '../types';

function HeaderClock() {
  const { openSheet } = useUi();
  const now = useNow(1000);
  return (
    <motion.button type="button" className="clock" whileTap={{ scale: 0.95 }} aria-label="カレンダーを開く" onClick={() => openSheet(<CalendarSheet />)}>
      <span className="clock-time">{timeLabel(now)}</span>
      <span className="clock-date">{now.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })}</span>
    </motion.button>
  );
}

const EDIT_SAFE = '.tile,.widget,.edit-bar,.widget-add,.widget-empty,.pager-dots';

export function Home() {
  const { state } = useAppState();
  const { openSheet } = useUi();
  const [editing, setEditing] = useState(false);
  const [page, setPage] = useState(0);
  const [grid, setGrid] = useState({ cols: colsFor(window.innerWidth), rows: 4 });
  const pagerRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const origin = useRef({ x: 0, y: 0 });
  const cancelPress = () => window.clearTimeout(timer.current);

  const apps = installedOrdered(state)
    .map(id => appById(state, id))
    .filter((a): a is AppDef => a !== undefined);
  const perPage = grid.cols * grid.rows;
  const appPageCount = Math.max(1, Math.ceil(apps.length / perPage));
  const pageCount = 1 + appPageCount;

  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const measure = () =>
      setGrid({
        cols: colsFor(window.innerWidth),
        rows: clampN(Math.floor((el.clientHeight + ROW_GAP) / (TILE_H + ROW_GAP)), 2, 6),
      });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScroll = () => {
    const el = pagerRef.current;
    if (el && el.clientWidth) setPage(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goTo = (i: number) => {
    const el = pagerRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (editing || (e.target as HTMLElement).closest('button,.tile,.widget,.edit-bar')) return;
    origin.current = { x: e.clientX, y: e.clientY };
    cancelPress();
    timer.current = window.setTimeout(() => {
      setEditing(true);
      navigator.vibrate?.(14);
    }, 520);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 12) cancelPress();
  };

  const onContextMenu = (e: ReactMouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('.tile,.widget')) return;
    e.preventDefault();
    setEditing(true);
  };

  const onBackgroundClick = (e: ReactMouseEvent<HTMLElement>) => {
    if (!editing) return;
    if ((e.target as HTMLElement).closest(EDIT_SAFE)) return;
    setEditing(false);
  };

  return (
    <main
      className={`home ${editing ? 'editing' : ''}`}
      aria-label="ホーム"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancelPress}
      onPointerLeave={cancelPress}
      onPointerCancel={cancelPress}
      onContextMenu={onContextMenu}
      onClick={onBackgroundClick}
    >
      <div className="ambient" aria-hidden="true">
        <motion.span className="blob b1" animate={{ x: [0, 60, -30, 0], y: [0, -40, 30, 0] }} transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="blob b2" animate={{ x: [0, -50, 40, 0], y: [0, 30, -50, 0] }} transition={{ duration: 32, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="blob b3" animate={{ x: [0, 30, -40, 0], y: [0, 50, 10, 0] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />
      </div>

      <header className="home-top">
        <HeaderClock />
        <div className="head-actions">
          <IconButton icon="add" label="ショートカット追加" onClick={() => openSheet(<AddShortcutSheet />)} />
          <IconButton icon="palette" label="テーマ" onClick={() => openSheet(<ThemeSheet />)} />
          <IconButton icon="widgets" label="ウィジェット" onClick={() => openSheet(<WidgetPickerSheet />)} />
        </div>
      </header>

      <AnimatePresence>
        {editing && (
          <motion.div
            key="edit"
            className="edit-bar"
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.97 }}
          >
            <span>ホームを編集中 · 画面の空いている場所をタップして完了</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={pagerRef} className="pager" onScroll={onScroll}>
        <section className="page page-widgets" aria-label="ウィジェット">
          <WidgetBoard editing={editing} onEnterEdit={() => setEditing(true)} />
          {!state.widgets.length && !editing && (
            <button type="button" className="widget-empty" onClick={() => openSheet(<WidgetPickerSheet />)}>
              <Icon name="add" />
              ウィジェットを追加
            </button>
          )}
        </section>
        <AppPages apps={apps} editing={editing} cols={grid.cols} rows={grid.rows} />
      </div>

      <div className="pager-dots" aria-label="ページ">
        {Array.from({ length: pageCount }, (_, i) => (
          <button
            key={i}
            type="button"
            className={i === page ? 'on' : ''}
            aria-label={i === 0 ? 'ウィジェットのページ' : `アプリ ${i} ページ目`}
            aria-current={i === page}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </main>
  );
}
