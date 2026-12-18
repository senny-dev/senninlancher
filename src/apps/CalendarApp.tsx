import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon } from '../components/Controls';
import { useNow } from '../lib/hooks';
import { calendarKey, uid } from '../lib/format';
import { EASE, DUR } from '../lib/motion';
import type { CalEvent } from '../types';

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

const slide: Variants = {
  enter: (d: number) => ({ x: d * 24, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d * -24, opacity: 0 }),
};

const dayOf = (y: number, m: number, d: number) => new Date(y, m, d);

function monthCells(cursor: Date): Date[] {
  const start = dayOf(cursor.getFullYear(), cursor.getMonth(), 1 - cursor.getDay());
  return Array.from({ length: 42 }, (_, i) => dayOf(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function EventSheet({ date }: { date: Date }) {
  const { dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  const [title, setTitle] = useState('');
  const [day, setDay] = useState(calendarKey(date));
  const [time, setTime] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = title.trim();
    if (!name || !day) return;
    const ev: CalEvent = { id: uid('e'), date: day, time, title: name };
    dispatch({ type: 'addEvent', event: ev });
    notify('予定を追加しました');
    closeSheet();
  };

  return (
    <form className="form cal-form" noValidate onSubmit={submit}>
      <h3 className="st">予定を追加</h3>
      <input className="field" value={title} autoFocus placeholder="タイトル" aria-label="タイトル" onChange={e => setTitle(e.target.value)} />
      <div className="cal-form-row">
        <input className="field" type="date" value={day} aria-label="日付" onChange={e => setDay(e.target.value)} />
        <input className="field" type="time" value={time} aria-label="時刻（任意）" onChange={e => setTime(e.target.value)} />
      </div>
      <div className="row end">
        <Button type="submit" disabled={!title.trim()}>追加</Button>
      </div>
    </form>
  );
}

export function CalendarApp() {
  const { state, dispatch } = useAppState();
  const { openSheet, notify } = useUi();
  const now = useNow(30000);
  const todayKey = calendarKey(now);
  const [cursor, setCursor] = useState(() => dayOf(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(() => dayOf(now.getFullYear(), now.getMonth(), now.getDate()));
  const [dir, setDir] = useState(1);
  const selKey = calendarKey(selected);

  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of state.events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [state.events]);

  const cells = useMemo(() => monthCells(cursor), [cursor]);
  const monthKey = `${cursor.getFullYear()}-${cursor.getMonth()}`;
  const dayEvents = byDay.get(selKey) ?? [];

  const move = (step: number) => {
    setDir(step);
    setCursor(c => dayOf(c.getFullYear(), c.getMonth() + step, 1));
  };

  const goToday = () => {
    setDir(dayOf(now.getFullYear(), now.getMonth(), now.getDate()) > selected ? 1 : -1);
    setCursor(dayOf(now.getFullYear(), now.getMonth(), 1));
    setSelected(dayOf(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  const pick = (d: Date) => {
    if (d.getMonth() !== cursor.getMonth()) {
      setDir(d > cursor ? 1 : -1);
      setCursor(dayOf(d.getFullYear(), d.getMonth(), 1));
    }
    setSelected(d);
  };

  return (
    <div className="cal-app">
      <header className="cal-top">
        <div className="cal-top-title">
          <span className="cal-top-month">{cursor.getFullYear()}年 {cursor.getMonth() + 1}月</span>
          <span className="cal-top-sub">{selected.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })}</span>
        </div>
        <button type="button" className="cal-today-btn" onClick={goToday}>今日</button>
        <button type="button" className="icon-btn" aria-label="前の月" onClick={() => move(-1)}>
          <Icon name="chevron_left" />
        </button>
        <button type="button" className="icon-btn" aria-label="次の月" onClick={() => move(1)}>
          <Icon name="chevron_right" />
        </button>
      </header>

      <div className="cal-week-row" aria-hidden="true">
        {WEEKDAYS.map((w, i) => (
          <span key={w} className={i === 0 ? 'sun' : i === 6 ? 'sat' : ''}>{w}</span>
        ))}
      </div>

      <AnimatePresence mode="popLayout" custom={dir} initial={false}>
        <motion.div
          key={monthKey}
          className="cal-grid-m"
          custom={dir}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: DUR.short, ease: EASE.decelerate }}
        >
          {cells.map(d => {
            const key = calendarKey(d);
            const out = d.getMonth() !== cursor.getMonth();
            const evs = byDay.get(key) ?? [];
            const cls = ['cal-cell', out ? 'out' : '', key === todayKey ? 'today' : '', key === selKey ? 'sel' : ''].join(' ');
            return (
              <button key={key} type="button" className={cls} aria-label={`${d.getMonth() + 1}月${d.getDate()}日${evs.length ? `、予定${evs.length}件` : ''}`} aria-pressed={key === selKey} onClick={() => pick(d)}>
                <span className="cal-num">{d.getDate()}</span>
                <span className="cal-dots">
                  {evs.slice(0, 3).map(e => (
                    <i key={e.id} />
                  ))}
                </span>
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      <section className="cal-agenda" aria-label="選択した日の予定">
        <h2 className="cal-agenda-title">{selected.getMonth() + 1}月{selected.getDate()}日の予定</h2>
        {dayEvents.length === 0 && <p className="sub cal-empty">予定はありません</p>}
        <ul className="cal-list">
          <AnimatePresence initial={false}>
            {dayEvents.map(e => (
              <motion.li
                key={e.id}
                className="cal-item"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: DUR.short, ease: EASE.standard }}
              >
                <span className="cal-bar-c" />
                <span className="cal-item-text">
                  <b>{e.title}</b>
                  <small>{e.time || '終日'}</small>
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`${e.title}を削除`}
                  onClick={() => {
                    dispatch({ type: 'deleteEvent', id: e.id });
                    notify('予定を削除しました');
                  }}
                >
                  <Icon name="delete" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>

      <button type="button" className="cal-fab" onClick={() => openSheet(<EventSheet date={selected} />)}>
        <Icon name="add" />
        <span>予定を追加</span>
      </button>
    </div>
  );
}
