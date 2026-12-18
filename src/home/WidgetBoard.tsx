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

export const ROW_UNIT = 112;
export const GAP = 12;
const MAX_H = 3;

const colsFor = (w: number) => (w >= 840 ? 6 : w >= 600 ? 4 : 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function useColumns() {
  const [cols, setCols] = useState(() => colsFor(window.innerWidth));
  useEffect(() => {
    const onResize = () => setCols(colsFor(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return cols;
}

interface ResizeHandleProps {
  id: WidgetId;
  size: WidgetSize;
  cols: number;
  boardRef: RefObject<HTMLElement>;
}

function ResizeHandle({ id, size, cols, boardRef }: ResizeHandleProps) {
  const { dispatch } = useAppState();
  const start = useRef<{ x: number; y: number; w: number; h: number; cell: number } | null>(null);

  const onDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const board = boardRef.current;
    if (!board) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = (board.clientWidth - GAP * (cols - 1)) / cols;
    start.current = { x: e.clientX, y: e.clientY, w: Math.min(size.w, cols), h: size.h, cell };
  };

  const onMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const s = start.current;
    if (!s) return;
    const w = clamp(s.w + Math.round((e.clientX - s.x) / (s.cell + GAP)), 1, cols);
    const h = clamp(s.h + Math.round((e.clientY - s.y) / (ROW_UNIT + GAP)), 1, MAX_H);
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
  const { openApp, openSheet } = useUi();
  const cols = useColumns();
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
      style={{ '--cols': cols, '--row': `${ROW_UNIT}px`, '--gap': `${GAP}px` } as CSSProperties}
    >
      <AnimatePresence mode="popLayout">
        {state.widgets.map((id, index) => {
          const Body = WIDGET_BODY[id];
          const meta = WIDGET_META[id];
          const size = sizeOf(id);
          const w = Math.min(size.w, cols);
          const link = meta.openApp && !editing ? meta.openApp : undefined;
          const wiggle = editing && !low;
          return (
            <motion.div
              key={id}
              layout
              className={`widget w-${id} ${editing ? 'editing' : ''} ${link ? 'link' : ''}`}
              style={{ gridColumn: `span ${w}`, gridRow: `span ${size.h}` }}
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
                    onClick={e => {
                      e.stopPropagation();
                      dispatch({ type: 'removeWidget', id });
                    }}
                  >
                    <Icon name="close" size={16} />
                  </motion.button>
                  <ResizeHandle id={id} size={size} cols={cols} boardRef={boardRef} />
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
