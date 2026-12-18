import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button } from '../components/Controls';
import { todayLabel, uid } from '../lib/format';
import type { Note } from '../types';

export function NotesApp() {
  const { state, dispatch } = useAppState();
  const { notify, confirm } = useUi();
  const [activeId, setActiveId] = useState<string | null>(state.notes[0]?.id ?? null);
  const active = state.notes.find(n => n.id === activeId);

  const create = () => {
    const note: Note = { id: uid('n'), title: '', body: '', updated: todayLabel() };
    dispatch({ type: 'addNote', note });
    setActiveId(note.id);
  };

  const patch = (p: Partial<Note>) => {
    if (active) dispatch({ type: 'updateNote', id: active.id, patch: { ...p, updated: todayLabel() } });
  };

  const remove = async () => {
    if (!active) return;
    const ok = await confirm({ title: 'メモを削除', message: 'このメモを削除します。元に戻せません。', confirmLabel: '削除', danger: true });
    if (!ok) return;
    const rest = state.notes.filter(n => n.id !== active.id);
    dispatch({ type: 'deleteNote', id: active.id });
    setActiveId(rest[0]?.id ?? null);
    notify('メモを削除しました');
  };

  return (
    <div className="notes-app">
      <div className="row">
        <Button variant="tonal" icon="add" onClick={create}>新規メモ</Button>
        <span className="sub grow" style={{ textAlign: 'right' }}>自動保存</span>
      </div>

      <div className="note-strip">
        <AnimatePresence initial={false}>
          {state.notes.map(n => (
            <motion.button
              key={n.id}
              layout
              type="button"
              className={`note-card ${n.id === activeId ? 'on' : ''}`}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveId(n.id)}
            >
              <b>{n.title || '無題'}</b>
              <small>{n.updated}</small>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {state.notes.length === 0 && <p className="empty">メモはまだありません</p>}

      <AnimatePresence mode="wait">
        {active && (
          <motion.div key={active.id} className="notes-editor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            <input className="field" maxLength={60} placeholder="タイトル" value={active.title} onChange={e => patch({ title: e.target.value })} />
            <textarea className="field area" placeholder="メモを入力" value={active.body} onChange={e => patch({ body: e.target.value })} />
            <div className="row end">
              <Button variant="text" className="danger" onClick={remove}>このメモを削除</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
