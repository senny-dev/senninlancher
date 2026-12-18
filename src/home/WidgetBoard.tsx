import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { WIDGET_META } from '../data/catalog';
import { WIDGET_BODY } from './widgets';
import { WidgetPickerSheet } from '../sheets/Sheets';
import { DUR, enter } from '../lib/motion';
import { isLow } from '../lib/perf';
import type { WidgetId, WidgetSize } from '../types';

export const SUB_ROW = 56;
export const GAP = 12;
const MIN_W = 2;
const MIN_H = 2;
const MAX_H = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const cellsFor = (w: number) => (w >= 840 ? 6 : w >= 600 ? 4 : 2);

function useSubColumns() {
  const [n, setN] = useState(() => cellsFor(window.innerWidth) * 2);
  useEffect(() => {
    const onResize = () => setN(cellsFor(window.innerWidth) * 2);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return n;
}

interface ResizeHandleProps {
  id: WidgetId;
  size: WidgetSize;
  n: number;
  boardRef: RefObject<HTMLElement>;
}

function ResizeHandle({ id, size, n, boardRef }: ResizeHandleProps) {
  const { dispatch } = useAppState();
  const start = useRef<{ x: number; y: number; w: number; h: number; pitch: number } | null>(null);

  const onDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const board = boardRef.current;
    if (!board) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = (board.clientWidth - GAP * (n - 1)) / n;
    start.current = { x: e.clientX, y: e.clientY, w: clamp(size.w, MIN_W, n), h: clamp(size.h, MIN_H, MAX_H), pitch: cell + GAP };
  };

  const onMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const s = start.current;
    if (!s) return;
    const w = clamp(s.w + Math.round((e.clientX - s.x) / s.pitch), MIN_W, n);
    const h = clamp(s.h + Math.round((e.clientY - s.y) / (SUB_ROW + GAP)), MIN_H, MAX_H);
    if (w !== size.w || h !== size.h) dispatch({ type: 'setWidgetSize', id, size: { w, h } });
  };

  const onUp = (e: ReactPointerEvent<HTMLSpanElement>) => {
    start.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <span
      className="widget-resize"
      role="slider"
      aria-label="サイズを変更"
      aria-valuetext={`幅 ${size.w}、高さ ${size.h}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <Icon name="open_in_full" size={18} />
    </span>
  );
}

export function WidgetBoard({ editing, onEnterEdit }: { editing: boolean; onEnterEdit: () => void }) {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet, confirm } = useUi();
  const n = useSubColumns();
  const boardRef = useRef<HTMLElement>(null);
  const pressTimer = useRef(0);
  const low = isLow();

  if (!state.widgets.length && !editing) return null;

  const sizeOf = (id: WidgetId): WidgetSize => state.widgetSizes[id] ?? WIDGET_META[id].size;
  const cancelPress = () => window.clearTimeout(pressTimer.current);

  return (
    <section
      ref={boardRef}
      className="widget-board"
      aria-label="ウィジェット"
      style={{ '--n': n, '--sub-row': `${SUB_ROW}px`, '--gap': `${GAP}px` } as CSSProperties}
    >
      <AnimatePresence mode="popLayout">
        {state.widgets.map((id, index) => {
          const Body = WIDGET_BODY[id];
          const meta = WIDGET_META[id];
          const size = sizeOf(id);
          const w = clamp(size.w, MIN_W, n);
          const h = clamp(size.h, MIN_H, MAX_H);
          const link = meta.openApp && !editing ? meta.openApp : undefined;
          const wiggle = editing && !low;
          return (
            <motion.div
              key={id}
              layout
              className={`widget w-${id} ${editing ? 'editing' : ''} ${link ? 'link' : ''}`}
              style={{ gridColumn: `span ${w}`, gridRow: `span ${h}` }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1, rotate: wiggle ? [-0.4, 0.4, -0.4] : 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{
                ...enter,
                delay: editing ? 0 : Math.min(index * 0.04, 0.2),
                rotate: wiggle ? { duration: 0.3, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' } : { duration: 0.2 },
              }}
              whileTap={link ? { scale: 0.98 } : undefined}
              onClick={link ? () => openApp(link) : undefined}
              onPointerDown={() => {
                if (editing) return;
                pressTimer.current = window.setTimeout(() => {
                  navigator.vibrate?.(14);
                  onEnterEdit();
                }, 500);
              }}
              onPointerUp={cancelPress}
              onPointerLeave={cancelPress}
              onPointerCancel={cancelPress}
            >
              <Body />
              {editing && (
                <>
                  <motion.button
                    type="button"
                    className="widget-remove"
                    aria-label={`${meta.name}を削除`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1, transition: { duration: DUR.short } }}
                    whileTap={{ scale: 0.88 }}
                    onClick={async e => {
                      e.stopPropagation();
                      const ok = await confirm({ title: 'ウィジェットを削除', message: `「${meta.name}」をホームから削除します。`, confirmLabel: '削除', danger: true });
                      if (ok) dispatch({ type: 'removeWidget', id });
                    }}
                  >
                    <Icon name="close" size={16} />
                  </motion.button>
                  <ResizeHandle id={id} size={{ w, h }} n={n} boardRef={boardRef} />
                </>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      {editing && (
        <motion.button type="button" layout className="widget-add" whileTap={{ scale: 0.98 }} onClick={() => openSheet(<WidgetPickerSheet />)}>
          <Icon name="add" />
          ウィジェットを追加
        </motion.button>
      )}
    </section>
  );
}
