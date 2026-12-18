import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { WIDGET_META } from '../data/catalog';
import { WIDGET_BODY } from './widgets';
import { WidgetPickerSheet } from '../sheets/Sheets';
import { DUR, enter } from '../lib/motion';
import { isLow } from '../lib/perf';
import { GAP, MIN_H, MIN_W, SUB_ROW, clampN, type Placed } from '../lib/layout';
import type { WidgetId } from '../types';

interface Preview {
  id: WidgetId;
  wpx: number;
  hpx: number;
}

interface HandleProps {
  id: WidgetId;
  n: number;
  rows: number;
  onPreview: (id: WidgetId, wpx: number, hpx: number) => void;
  onCommit: (id: WidgetId, w: number, h: number) => void;
  onCancel: () => void;
}

function ResizeHandle({ id, n, rows, onPreview, onCommit, onCancel }: HandleProps) {
  const start = useRef<{ x: number; y: number; wpx: number; hpx: number; pageW: number } | null>(null);
  const last = useRef<{ wpx: number; hpx: number } | null>(null);
  const pitch = useRef(0);

  const onDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const widget = e.currentTarget.closest('.widget') as HTMLElement | null;
    const page = e.currentTarget.closest('.page-widgets') as HTMLElement | null;
    if (!widget || !page) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = widget.getBoundingClientRect();
    pitch.current = (page.clientWidth - GAP * (n - 1)) / n + GAP;
    start.current = { x: e.clientX, y: e.clientY, wpx: r.width, hpx: r.height, pageW: page.clientWidth };
    last.current = null;
  };

  const onMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const s = start.current;
    if (!s) return;
    const minW = Math.max(MIN_W * pitch.current - GAP, 1);
    const wpx = Math.min(Math.max(s.wpx + (e.clientX - s.x), minW), s.pageW);
    const maxH = rows * (SUB_ROW + GAP) - GAP;
    const hpx = Math.min(Math.max(s.hpx + (e.clientY - s.y), MIN_H * (SUB_ROW + GAP) - GAP), maxH);
    last.current = { wpx, hpx };
    onPreview(id, wpx, hpx);
  };

  const onUp = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const s = start.current;
    start.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const l = last.current;
    last.current = null;
    if (!s || !l) {
      onCancel();
      return;
    }
    const w = clampN(Math.round((l.wpx + GAP) / pitch.current), MIN_W, n);
    const h = clampN(Math.round((l.hpx + GAP) / (SUB_ROW + GAP)), MIN_H, rows);
    onCommit(id, w, h);
  };

  return (
    <span className="widget-resize" role="slider" aria-label="サイズを変更" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <Icon name="open_in_full" size={18} />
    </span>
  );
}

interface WidgetPagesProps {
  pages: Placed[][];
  n: number;
  rows: number;
  editing: boolean;
  onEnterEdit: () => void;
}

export function WidgetPages({ pages, n, rows, editing, onEnterEdit }: WidgetPagesProps) {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet, confirm } = useUi();
  const pressTimer = useRef(0);
  const [preview, setPreview] = useState<Preview | null>(null);
  const low = isLow();
  const cancelPress = () => window.clearTimeout(pressTimer.current);
  const onPreview = (id: WidgetId, wpx: number, hpx: number) => setPreview({ id, wpx, hpx });
  const onCommit = (id: WidgetId, w: number, h: number) => {
    dispatch({ type: 'setWidgetSize', id, size: { w, h } });
    setPreview(null);
  };
  const onCancel = () => setPreview(null);
  const empty = state.widgets.length === 0;

  return (
    <>
      {pages.map((list, pi) => (
        <section
          key={pi}
          className="page page-widgets"
          aria-label={`ウィジェット ${pi + 1} ページ目`}
          style={{ '--n': n, '--r': rows, '--sub-row': `${SUB_ROW}px`, '--gap': `${GAP}px` } as CSSProperties}
        >
          {pi === 0 && empty && !editing && (
            <button type="button" className="widget-empty" onClick={() => openSheet(<WidgetPickerSheet />)}>
              <Icon name="add" />
              ウィジェットを追加
            </button>
          )}
          <AnimatePresence mode="popLayout">
            {list.map((p, index) => {
              const Body = WIDGET_BODY[p.id];
              const meta = WIDGET_META[p.id];
              const pv = preview && preview.id === p.id ? preview : null;
              const link = meta.openApp && !editing ? meta.openApp : undefined;
              const wiggle = editing && !low;
              const sizeStyle: CSSProperties = pv
                ? { width: pv.wpx, height: pv.hpx, justifySelf: 'start', alignSelf: 'start', zIndex: 5 }
                : {};
              return (
                <motion.div
                  key={p.id}
                  layout={!pv}
                  className={`widget w-${p.id} ${editing ? 'editing' : ''} ${link ? 'link' : ''}`}
                  style={{ gridColumn: `${p.col + 1} / span ${p.w}`, gridRow: `${p.row + 1} / span ${p.h}`, ...sizeStyle }}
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
                          if (ok) dispatch({ type: 'removeWidget', id: p.id });
                        }}
                      >
                        <Icon name="close" size={16} />
                      </motion.button>
                      <ResizeHandle id={p.id} n={n} rows={rows} onPreview={onPreview} onCommit={onCommit} onCancel={onCancel} />
                    </>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </section>
      ))}
    </>
  );
}

