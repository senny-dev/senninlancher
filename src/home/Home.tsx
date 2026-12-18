import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { appById, orderedKeys, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { useNow } from '../lib/hooks';
import { timeLabel } from '../lib/format';
import { Icon, IconButton } from '../components/Controls';
import { ThemeSheet, WidgetPickerSheet } from '../sheets/Sheets';
import { CalendarSheet } from '../sheets/CalendarSheet';
import { NoticeSheet } from '../components/Notices';
import { useNotices } from '../lib/notices';
import { HomePages } from './HomePages';
import { APP_SIZE, GAP, SUB_ROW, clampN, packItems, widgetCellsFor, type Item } from '../lib/layout';
import { WIDGET_META } from '../data/catalog';
import type { AppState, WidgetId } from '../types';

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

function NoticeButton() {
  const { unread } = useNotices();
  const { openSheet } = useUi();
  return (
    <motion.button type="button" className="icon-btn notice-btn" whileTap={{ scale: 0.9 }} aria-label={unread ? `通知（未読${unread}件）` : '通知'} onClick={() => openSheet(<NoticeSheet />)}>
      <Icon name="notifications" />
      {unread > 0 && <span className="notice-badge">{unread > 9 ? '9+' : unread}</span>}
    </motion.button>
  );
}

function toItem(key: string, state: AppState): Item | null {
  const i = key.indexOf(':');
  const type = key.slice(0, i);
  const id = key.slice(i + 1);
  if (type === 'w') {
    const wid = id as WidgetId;
    const size = state.widgetSizes[wid] ?? WIDGET_META[wid].size;
    return { key, kind: 'w', id, w: size.w, h: size.h };
  }
  if (!appById(state, id)) return null;
  return { key, kind: 'a', id, w: APP_SIZE.w, h: APP_SIZE.h };
}

const EDIT_SAFE = '.tile,.home-app,.widget,.edit-bar,.edit-tools,.pager-dots,.home-nav,.dot-x,.app-x';

export function Home() {
  const { state, dispatch } = useAppState();
  const { openSheet, openRecents, goBack, confirm, notify } = useUi();
  const [editing, setEditing] = useState(false);
  const [page, setPage] = useState(0);
  const [grid, setGrid] = useState({ n: 4, r: 4 });
  const pagerRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const origin = useRef({ x: 0, y: 0 });
  const cancelPress = () => window.clearTimeout(timer.current);

  const items = orderedKeys(state).map(k => toItem(k, state)).filter((i): i is Item => i !== null);
  const pages = packItems(items, grid.n, grid.r, state.homePos);
  const pageCount = pages.length;

  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const measure = () => {
      const w = window.innerWidth;
      setGrid({
        n: widgetCellsFor(w) * 2,
        r: clampN(Math.floor((el.clientHeight + GAP) / (SUB_ROW + GAP)), 1, 12),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scrollToPage = (i: number) => {
    const el = pagerRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  const onScroll = () => {
    const el = pagerRef.current;
    if (el && el.clientWidth) setPage(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goHome = () => {
    setEditing(false);
    scrollToPage(0);
  };

  const deletePage = async (i: number) => {
    const removeWidgets: WidgetId[] = [];
    const uninstallIds: string[] = [];
    (pages[i] ?? []).forEach(p => {
      if (p.kind === 'w') removeWidgets.push(p.id as WidgetId);
      else uninstallIds.push(p.id);
    });
    const removable = uninstallIds.filter(id => !appById(state, id)?.system);
    const count = removeWidgets.length + removable.length;
    if (count === 0) {
      notify('このページには削除できる項目がありません');
      return;
    }
    const ok = await confirm({
      title: 'ページを削除',
      message: `このページの${count}個の項目をホームから削除します。アプリはストアから再インストールできます。ショートカットと開発したアプリは消えます。`,
      confirmLabel: '削除',
      danger: true,
    });
    if (!ok) return;
    removeWidgets.forEach(id => dispatch({ type: 'removeWidget', id }));
    removable.forEach(id => dispatch({ type: 'uninstall', id }));
    notify('ページを削除しました');
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (editing || (e.target as HTMLElement).closest('button,.tile,.home-app,.widget,.edit-bar')) return;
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
    if ((e.target as HTMLElement).closest('.tile,.home-app,.widget')) return;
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
          <NoticeButton />
          <IconButton icon="palette" label="テーマ" onClick={() => openSheet(<ThemeSheet />)} />
          <IconButton icon="widgets" label="ウィジェット" onClick={() => openSheet(<WidgetPickerSheet />)} />
        </div>
      </header>

      <AnimatePresence>
        {editing && (
          <motion.div key="edit" className="edit-bar" initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14, scale: 0.97 }}>
            <span>ページの編集 · 画面の空いている場所をタップして完了</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={pagerRef} className="pager" onScroll={onScroll}>
        <HomePages pages={pages} n={grid.n} rows={grid.r} editing={editing} pagerRef={pagerRef} onEnterEdit={() => setEditing(true)} />
      </div>

      {editing && (
        <div className="edit-tools">
          <button type="button" className="widget-add-btn" onClick={() => openSheet(<WidgetPickerSheet />)}>
            <Icon name="add" />
            ウィジェットを追加
          </button>
        </div>
      )}

      <div className={`pager-dots ${editing ? 'editing' : ''}`} aria-label="ページ">
        {Array.from({ length: pageCount }, (_, i) => {
          const label = `ホーム ${i + 1}`;
          return (
            <button key={i} type="button" data-page-dot={i} className={`${i === page ? 'on' : ''} ${editing ? 'pill' : ''}`} aria-label={label} aria-current={i === page} onClick={() => scrollToPage(i)}>
              {editing && <span className="dot-label">{label}</span>}
              {editing && (
                <span
                  role="button"
                  tabIndex={0}
                  className="dot-x"
                  aria-label={`${label}を削除`}
                  onClick={e => {
                    e.stopPropagation();
                    deletePage(i);
                  }}
                >
                  <Icon name="close" size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <nav className="gnav home-nav" aria-label="ホーム操作">
        <motion.button type="button" className="gbtn" aria-label="戻る" whileTap={{ scale: 0.92 }} onClick={goBack}>
          <Icon name="arrow_back" />
        </motion.button>
        <motion.button type="button" className="gbtn" aria-label="ホーム" whileTap={{ scale: 0.92 }} onClick={goHome}>
          <span className="gpill" />
        </motion.button>
        <motion.button type="button" className="gbtn" aria-label="起動中のアプリ" whileTap={{ scale: 0.92 }} onClick={openRecents}>
          <Icon name="view_carousel" />
        </motion.button>
      </nav>
    </main>
  );
}
