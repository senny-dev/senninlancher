import { useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useUi } from '../state/UiContext';
import { useNow } from '../lib/hooks';
import { timeLabel } from '../lib/format';
import { Button, IconButton } from '../components/Controls';
import { AddShortcutSheet, ThemeSheet, WidgetPickerSheet } from '../sheets/Sheets';
import { CalendarSheet } from '../sheets/CalendarSheet';
import { AppGrid } from './AppGrid';
import { WidgetBoard } from './WidgetBoard';
import { SearchBar } from './SearchBar';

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

export function Home() {
  const { openSheet } = useUi();
  const [editing, setEditing] = useState(false);
  const timer = useRef(0);
  const origin = useRef({ x: 0, y: 0 });
  const cancelPress = () => window.clearTimeout(timer.current);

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
    >
      <div className="ambient" aria-hidden="true">
        <motion.span className="blob b1" animate={{ x: [0, 60, -30, 0], y: [0, -40, 30, 0] }} transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="blob b2" animate={{ x: [0, -50, 40, 0], y: [0, 30, -50, 0] }} transition={{ duration: 32, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="blob b3" animate={{ x: [0, 30, -40, 0], y: [0, 50, 10, 0] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />
      </div>

      <header className="home-top">
        <div className="head-actions">
          <IconButton icon="add" label="ショートカット追加" onClick={() => openSheet(<AddShortcutSheet />)} />
          <IconButton icon="palette" label="テーマ" onClick={() => openSheet(<ThemeSheet />)} />
          <IconButton icon="widgets" label="ウィジェット" onClick={() => openSheet(<WidgetPickerSheet />)} />
        </div>
        <HeaderClock />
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
            <span>ホームを編集中 · ドラッグで並べ替え</span>
            <Button variant="filled" onClick={() => setEditing(false)}>完了</Button>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchBar />
      <WidgetBoard editing={editing} onEnterEdit={() => setEditing(true)} />
      <AppGrid editing={editing} />
    </main>
  );
}
