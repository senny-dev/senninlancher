import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { Button, Icon } from '../components/Controls';
import { uid } from '../lib/format';
import { useUi } from '../state/UiContext';

export function TodoApp() {
  const { state, dispatch } = useAppState();
  const [text, setText] = useState('');
  const { confirm } = useUi();
  const total = state.todos.length;
  const done = state.todos.filter(t => t.done).length;

  const add = (e: FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    dispatch({ type: 'addTodo', todo: { id: uid('t'), text: v, done: false } });
    setText('');
  };

  return (
    <div className="todo-app">
      <form className="row" onSubmit={add}>
        <input className="field" value={text} maxLength={120} placeholder="新しいタスク" onChange={e => setText(e.target.value)} />
        <Button type="submit">追加</Button>
      </form>
      <div className="progress">
        <motion.span animate={{ width: total ? `${(done / total) * 100}%` : '0%' }} transition={{ type: 'spring', stiffness: 140, damping: 22 }} />
      </div>
      <div className="sub">{done} / {total} 完了</div>

      <div className="todo-list">
        <AnimatePresence initial={false}>
          {state.todos.map(t => (
            <motion.div
              key={t.id}
              layout
              className={`todo ${t.done ? 'done' : ''}`}
              initial={{ opacity: 0, scale: 0.95, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, x: 60 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            >
              <button type="button" className="todo-check" aria-label={t.done ? '未完了に戻す' : '完了にする'} onClick={() => dispatch({ type: 'toggleTodo', id: t.id })}>
                <motion.span
                  className="check-core"
                  animate={{ scale: t.done ? 1 : 0, opacity: t.done ? 1 : 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                >
                  <Icon name="check" size={16} />
                </motion.span>
              </button>
              <span className="todo-text">{t.text}</span>
              <motion.button type="button" className="icon-btn sm" aria-label="削除" whileTap={{ scale: 0.85 }} onClick={() => confirm({ title: 'タスクを削除', message: `「${t.text}」を削除します。`, confirmLabel: '削除', danger: true }).then(ok => { if (ok) dispatch({ type: 'deleteTodo', id: t.id }); })}>
                <Icon name="delete" size={18} />
              </motion.button>
            </motion.div>
          ))}
        </AnimatePresence>
        {total === 0 && <p className="empty">タスクはありません</p>}
      </div>
    </div>
  );
}
