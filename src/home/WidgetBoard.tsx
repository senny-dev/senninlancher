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

interface Preview {
  id: WidgetId;
  wpx: number;
  hpx: number;
}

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
  n: number;
  boardRef: RefObject<HTMLElement>;
  onPreview: (id: WidgetId, wpx: number, hpx: number) => void;
  onCommit: (id: WidgetId, w: number, h: number) => void;
  onCancel: () => void;
}

function ResizeHandle({ id, n, boardRef, onPreview, onCommit, onCancel }: ResizeHandleProps) {
  const start = useRef<{ x: number; y: number; wpx: number; hpx: number } | null>(null);
  const last = useRef<{ wpx: number; hpx: number } | null>(null);

  const pitch = () => {
    const board = boardRef.current;
    if (!board) return 0;
    return (board.clientWidth - GAP * (n - 1)) / n + GAP;
  };

  const onDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const widget = e.currentTarget.closest('.widget') as HTMLElement | null;
    if (!widget) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = widget.getBoundingClientRect();
    start.current = { x: e.clientX, y: e.clientY, wpx: r.width, hpx: r.height };
    last.current = null;
  };

  const onMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const s = start.current;
    const board = boardRef.current;
    if (!s || !board) return;
    const minW = Math.min(MIN_W * pitch() - GAP, board.clientWidth);
    const wpx = clamp(s.wpx + (e.clientX - s.x), minW, board.clientWidth);
    const hpx = Math.max(MIN_H * (SUB_ROW + GAP) - GAP, s.hpx + (e.clientY - s.y));
    last.current = { wpx, hpx };
    onPreview(id, wpx, hpx);
  };

  const onUp = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const s = start.current;
    start.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const l = last.current;
    last.current = null;
    if (!s || !l || !boardRef.current) {
      onCancel();
      return;
    }
    const w = clamp(Math.round((l.wpx + GAP) / pitch()), MIN_W, n);
    const h = clamp(Math.round((l.hpx + GAP) / (SUB_ROW + GAP)), MIN_H, MAX_H);
    onCommit(id, w, h);
  };

  return (
    <span
      className="widget-resize"
      role="slider"
      aria-label="サイズを変更"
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
  const [preview, setPreview] = useState<Preview | null>(null);
  const low = isLow();

  if (!state.widgets.length && !editing) return null;

  const sizeOf = (id: WidgetId): WidgetSize => state.widgetSizes[id] ?? WIDGET_META[id].size;
  const cancelPress = () => window.clearTimeout(pressTimer.current);
  const onPreview = (id: WidgetId, wpx: number, hpx: number) => setPreview({ id, wpx, hpx });
  const onCommit = (id: WidgetId, w: number, h: number) => {
    dispatch({ type: 'setWidgetSize', id, size: { w, h } });
    setPreview(null);
  };
  const onCancel = () => setPreview(null);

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
          const pv = preview && preview.id === id ? preview : null;
          const link = meta.openApp && !editing ? meta.openApp : undefined;
          const wiggle = editing && !low;
          const sizeStyle: CSSProperties = pv
            ? { width: pv.wpx, height: pv.hpx, justifySelf: 'start', alignSelf: 'start', zIndex: 5 }
            : {};
          return (
            <motion.div
              key={id}
              layout={!pv}
              className={`widget w-${id} ${editing ? 'editing' : ''} ${link ? 'link' : ''}`}
              style={{ gridColumn: `span ${w}`, gridRow: `span ${h}`, ...sizeStyle }}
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
                  <ResizeHandle id={id} n={n} boardRef={boardRef} onPreview={onPreview} onCommit={onCommit} onCancel={onCancel} />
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
