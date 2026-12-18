import { useState } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useNow } from '../lib/hooks';
import { calendarKey, timeLabel } from '../lib/format';
import { Icon } from '../components/Controls';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

const slide: Variants = {
  enter: (d: number) => ({ x: d * 36, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d * -36, opacity: 0 }),
};

function monthDays(cursor: Date) {
  const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1 - cursor.getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export function CalendarSheet() {
  const now = useNow(1000);
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const [dir, setDir] = useState(1);
  const todayKey = calendarKey(now);
  const selKey = calendarKey(selected);
  const monthKey = `${cursor.getFullYear()}-${cursor.getMonth()}`;

  const move = (step: number) => {
    setDir(step);
    setCursor(c => new Date(c.getFullYear(), c.getMonth() + step, 1));
  };

  const goToday = () => {
    setDir(1);
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  return (
    <div className="cal">
      <div className="cal-hero">
        <div>
          <div className="cal-now">{timeLabel(now)}</div>
          <div className="cal-today">{now.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</div>
        </div>
        <button type="button" className="chip-btn" onClick={goToday}>今日</button>
      </div>

      <div className="cal-bar">
        <span className="cal-month">
          {cursor.getFullYear()}年 {cursor.getMonth() + 1}月
        </span>
        <div className="cal-nav">
          <button type="button" aria-label="前の月" onClick={() => move(-1)}>
            <Icon name="chevron_left" />
          </button>
          <button type="button" aria-label="次の月" onClick={() => move(1)}>
            <Icon name="chevron_right" />
          </button>
        </div>
      </div>

      <div className="cal-week">
        {WEEKDAYS.map(w => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={monthKey}
          className="cal-grid"
          custom={dir}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {monthDays(cursor).map(d => {
            const key = calendarKey(d);
            const inMonth = d.getMonth() === cursor.getMonth();
            const sel = key === selKey;
            const isToday = key === todayKey;
            return (
              <button
                key={key}
                type="button"
                className={`cal-day ${inMonth ? '' : 'muted'} ${isToday ? 'today' : ''} ${sel ? 'sel' : ''}`}
                onClick={() => {
                  setSelected(d);
                  if (!inMonth) setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
              >
                {sel && <motion.span layoutId="cal-sel" className="cal-sel-bg" transition={{ type: 'spring', stiffness: 460, damping: 34 }} />}
                <span className="cal-num">{d.getDate()}</span>
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      <div className="cal-detail">
        <div>
          <strong>{selected.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}</strong>
          <small>{selKey === todayKey ? '今日' : '選択中の日付'}</small>
        </div>
        <Icon name="event" />
      </div>
    </div>
  );
}
