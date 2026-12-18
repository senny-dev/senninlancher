import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi, type Origin } from '../state/UiContext';
import { AppIcon, Icon } from '../components/Controls';
import { WIDGET_META } from '../data/catalog';
import { WIDGET_BODY } from './widgets';
import { AppActionSheet, WidgetPickerSheet } from '../sheets/Sheets';
import { DUR, enter } from '../lib/motion';
import { isLow } from '../lib/perf';
import { GAP, MIN_H, MIN_W, SUB_ROW, clampN, type Placed } from '../lib/layout';
import type { AppDef, WidgetId } from '../types';

interface Preview {
  key: string;
  wpx: number;
  hpx: number;
}

const place = (p: Placed): CSSProperties => ({
  gridColumn: `${p.col + 1} / span ${p.w}`,
  gridRow: `${p.row + 1} / span ${p.h}`,
});

interface ResizeProps {
  id: WidgetId;
  n: number;
  rows: number;
  onPreview: (wpx: number, hpx: number) => void;
  onCommit: (w: number, h: number) => void;
  onCancel: () => void;
}

function ResizeHandle({ n, rows, onPreview, onCommit, onCancel }: ResizeProps) {
  const start = useRef<{ x: number; y: number; wpx: number; hpx: number; pageW: number } | null>(null);
  const last = useRef<{ wpx: number; hpx: number } | null>(null);
  const pitch = useRef(0);

  const onDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const widget = e.currentTarget.closest('.widget') as HTMLElement | null;
    const page = e.currentTarget.closest('.page-home') as HTMLElement | null;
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
    onPreview(wpx, hpx);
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
    onCommit(clampN(Math.round((l.wpx + GAP) / pitch.current), MIN_W, n), clampN(Math.round((l.hpx + GAP) / (SUB_ROW + GAP)), MIN_H, rows));
  };

  return (
    <span className="widget-resize" role="slider" aria-label="サイズを変更" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <Icon name="open_in_full" size={18} />
    </span>
  );
}

interface AppItemProps {
  app: AppDef;
  p: Placed;
  index: number;
  editing: boolean;
  over: boolean;
  onActivate: (app: AppDef, o: Origin) => void;
  onHold: (app: AppDef) => void;
  onUninstall: (app: AppDef) => void;
  onDragMove: (key: string, e: PointerEvent) => void;
  onDragEnd: (key: string) => void;
}

function AppItem({ app, p, index, editing, over, onActivate, onHold, onUninstall, onDragMove, onDragEnd }: AppItemProps) {
  const timer = useRef(0);
  const held = useRef(false);
  const clear = () => window.clearTimeout(timer.current);
  const wiggle = editing && !isLow();
  return (
    <motion.div
      layout
      role="button"
      tabIndex={0}
      data-item-key={p.key}
      aria-label={app.name}
      className={`home-app ${over ? 'over' : ''} ${editing ? 'editing' : ''}`}
      style={place(p)}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1, rotate: wiggle ? [-1.6, 1.6, -1.6] : 0 }}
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
      onDrag={e => onDragMove(p.key, e as PointerEvent)}
      onDragEnd={() => onDragEnd(p.key)}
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
      <AppIcon icon={app.icon} color={app.color} size={48} />
      <span className="label">{app.name}</span>
      {editing && !app.system && (
        <motion.span
          role="button"
          tabIndex={0}
          className="app-x"
          aria-label={`${app.name}をアンインストール`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={e => {
            e.stopPropagation();
            onUninstall(app);
          }}
        >
          <Icon name="close" size={14} />
        </motion.span>
      )}
    </motion.div>
  );
}

interface HomePagesProps {
  pages: Placed[][];
  n: number;
  rows: number;
  editing: boolean;
  pagerRef: RefObject<HTMLDivElement>;
  onEnterEdit: () => void;
}

export function HomePages({ pages, n, rows, editing, pagerRef, onEnterEdit }: HomePagesProps) {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet, confirm, notify } = useUi();
  const [overKey, setOverKey] = useState<string | null>(null);
  const [overPage, setOverPage] = useState<number | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const pressTimer = useRef(0);
  const edgeAt = useRef(0);
  const low = isLow();

  const flat = pages.flat().map(p => p.key);
  const pageStart: number[] = [];
  let acc = 0;
  pages.forEach(list => {
    pageStart.push(acc);
    acc += list.length;
  });
  const empty = flat.length === 0;
  const cancelPress = () => window.clearTimeout(pressTimer.current);

  const dragMove = (key: string, e: PointerEvent) => {
    const els = document.elementsFromPoint(e.clientX, e.clientY);
    const item = els
      .map(el => (el as Element).closest<HTMLElement>('[data-item-key]'))
      .find((el): el is HTMLElement => el !== null && el.dataset.itemKey !== key);
    const dot = els.map(el => (el as Element).closest<HTMLElement>('[data-page-dot]')).find((el): el is HTMLElement => el !== null);
    setOverKey(item?.dataset.itemKey ?? null);
    setOverPage(!item && dot ? Number(dot.dataset.pageDot) : null);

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

  const dragEnd = (key: string) => {
    const from = flat.indexOf(key);
    let to = -1;
    if (overKey) to = flat.indexOf(overKey);
    else if (overPage !== null && overPage < pageStart.length) to = pageStart[overPage];
    if (from >= 0 && to >= 0 && to !== from) {
      const next = [...flat];
      next.splice(from, 1);
      next.splice(to - (from < to ? 1 : 0), 0, key);
      dispatch({ type: 'setHomeOrder', order: next });
    }
    setOverKey(null);
    setOverPage(null);
  };

  const activate = (app: AppDef, o: Origin) => {
    if (app.url) {
      window.open(app.url, '_blank', 'noopener');
      return;
    }
    openApp(app.id, o);
  };

  const uninstall = async (app: AppDef) => {
    const ok = await confirm({ title: 'アプリを削除', message: `「${app.name}」をホームから削除します。ストアから再インストールできます。`, confirmLabel: '削除', danger: true });
    if (ok) {
      dispatch({ type: 'uninstall', id: app.id });
      notify(`「${app.name}」を削除しました`);
    }
  };

  const renderWidget = (p: Placed, index: number) => {
    const id = p.id as WidgetId;
    const Body = WIDGET_BODY[id];
    const meta = WIDGET_META[id];
    const pv = preview && preview.key === p.key ? preview : null;
    const link = meta.openApp && !editing ? meta.openApp : undefined;
    const wiggle = editing && !low;
    const sizeStyle: CSSProperties = pv ? { width: pv.wpx, height: pv.hpx, justifySelf: 'start', alignSelf: 'start', zIndex: 5 } : {};
    return (
      <motion.div
        key={p.key}
        layout={!pv}
        data-item-key={p.key}
        className={`widget w-${id} ${editing ? 'editing' : ''} ${link ? 'link' : ''}`}
        style={{ ...place(p), ...sizeStyle }}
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
            <ResizeHandle
              id={id}
              n={n}
              rows={rows}
              onPreview={(wpx, hpx) => setPreview({ key: p.key, wpx, hpx })}
              onCommit={(w, h) => {
                dispatch({ type: 'setWidgetSize', id, size: { w, h } });
                setPreview(null);
              }}
              onCancel={() => setPreview(null)}
            />
          </>
        )}
      </motion.div>
    );
  };

  const renderApp = (p: Placed, index: number) => {
    const app = appById(state, p.id);
    if (!app) return null;
    return (
      <AppItem
        key={p.key}
        app={app}
        p={p}
        index={index}
        editing={editing}
        over={overKey === p.key}
        onActivate={activate}
        onHold={a => openSheet(<AppActionSheet id={a.id} />)}
        onUninstall={uninstall}
        onDragMove={dragMove}
        onDragEnd={dragEnd}
      />
    );
  };

  return (
    <>
      {pages.map((list, pi) => (
        <section
          key={pi}
          className="page page-home"
          data-page={pi}
          aria-label={`ホーム ${pi + 1} ページ目`}
          style={{ '--n': n, '--r': rows, '--sub-row': `${SUB_ROW}px`, '--gap': `${GAP}px` } as CSSProperties}
        >
          {pi === 0 && empty && !editing && (
            <button type="button" className="widget-empty" onClick={() => openSheet(<WidgetPickerSheet />)}>
              <Icon name="add" />
              ウィジェットを追加
            </button>
          )}
          <AnimatePresence mode="popLayout">
            {list.map((p, index) => (p.kind === 'a' ? renderApp(p, index) : renderWidget(p, index)))}
          </AnimatePresence>
        </section>
      ))}
    </>
  );
}
