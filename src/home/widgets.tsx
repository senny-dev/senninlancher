import type { ComponentType } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useAnimatedNumber, useNow } from '../lib/hooks';
import { pad } from '../lib/format';
import type { WidgetId } from '../types';

const R = 44;
const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

function ClockWidget() {
  const now = useNow(1000);
  const sec = now.getSeconds();
  return (
    <div className="w-body clock-w">
      <svg className="w-ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="w-ring-track" cx="50" cy="50" r={R} />
        <motion.circle className="w-ring-fill" cx="50" cy="50" r={R} pathLength={1} initial={false} animate={{ pathLength: sec / 60 }} transition={{ duration: 0.9, ease: 'linear' }} />
      </svg>
      <div className="w-clock-text">
        <span className="w-clock-time">
          {pad(now.getHours())}:{pad(now.getMinutes())}
        </span>
        <span className="w-clock-sec">{pad(sec)} 秒</span>
      </div>
    </div>
  );
}

function DateWidget() {
  const now = useNow(60000);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const week = Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  return (
    <div className="w-body date-w">
      <div className="w-date-head">
        <span>{now.toLocaleDateString('ja-JP', { weekday: 'long' })}</span>
        <span>
          {now.getFullYear()}年{now.getMonth() + 1}月
        </span>
      </div>
      <motion.span key={now.getDate()} className="w-day" initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
        {now.getDate()}
      </motion.span>
      <div className="w-week">
        {week.map((d, i) => {
          const on = d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
          return (
            <span key={i} className={`w-dot ${on ? 'on' : ''}`}>
              <small>{WEEK[i]}</small>
              <b>{d.getDate()}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function NotesWidget() {
  const { state } = useAppState();
  const count = useAnimatedNumber(state.notes.length);
  const latest = state.notes.slice(0, 2);
  return (
    <div className="w-body notes-w">
      <div className="w-kicker">メモ</div>
      <div className="w-big">
        <b>{count}</b>
        <span>件</span>
      </div>
      <ul className="w-list">
        {latest.length ? (
          latest.map(n => (
            <motion.li key={n.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
              {n.title || '無題'}
            </motion.li>
          ))
        ) : (
          <li className="muted">まだありません</li>
        )}
      </ul>
    </div>
  );
}

function TasksWidget() {
  const { state } = useAppState();
  const total = state.todos.length;
  const done = state.todos.filter(t => t.done).length;
  const remaining = useAnimatedNumber(total - done);
  const ratio = total ? done / total : 0;
  return (
    <div className="w-body tasks-w">
      <svg className="w-ring small" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="w-ring-track" cx="50" cy="50" r={R} />
        <motion.circle className="w-ring-fill" cx="50" cy="50" r={R} pathLength={1} initial={false} animate={{ pathLength: ratio }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </svg>
      <div className="w-tasks-text">
        <div className="w-kicker">未完了</div>
        <div className="w-big">
          <b>{remaining}</b>
          <span>件</span>
        </div>
      </div>
    </div>
  );
}

export const WIDGET_BODY: Record<WidgetId, ComponentType> = {
  clock: ClockWidget,
  date: DateWidget,
  notes: NotesWidget,
  tasks: TasksWidget,
};
