import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BUILTIN_APPS, STORE_CATEGORIES } from '../data/catalog';
import { useAppState } from '../state/AppStateContext';
import { useAppActions } from '../state/useAppActions';
import { useUi } from '../state/UiContext';
import { AppIcon, Button, Icon } from '../components/Controls';

export function StoreApp() {
  const { state } = useAppState();
  const { install, uninstall } = useAppActions();
  const { openApp, confirm } = useUi();
  const [category, setCategory] = useState('すべて');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const list = BUILTIN_APPS.filter(
    a =>
      !a.system &&
      (category === 'すべて' || a.category === category) &&
      (!q || [a.name, a.desc, a.category].some(v => v.toLowerCase().includes(q))),
  );

  return (
    <div className="store">
      <h1 className="store-title">ストア</h1>
      <label className="search">
        <Icon name="search" />
        <input type="search" value={query} placeholder="アプリを検索" autoComplete="off" onChange={e => setQuery(e.target.value)} />
      </label>
      <div className="chips">
        {STORE_CATEGORIES.map(c => (
          <motion.button key={c} type="button" className={`chip ${c === category ? 'sel' : ''}`} whileTap={{ scale: 0.94 }} onClick={() => setCategory(c)}>
            {c === category && <Icon name="check" size={16} />}
            {c}
          </motion.button>
        ))}
      </div>
      <p className="sub">{list.length} 件</p>
      <div className="store-grid">
        <AnimatePresence mode="popLayout">
          {list.map(a => {
            const inst = state.installed.includes(a.id);
            return (
              <motion.article key={a.id} layout className="sc" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92 }}>
                <div className="sc-top">
                  <AppIcon icon={a.icon} color={a.color} size={52} />
                  <div>
                    <b className="sc-name">{a.name}</b>
                    <span className="tag">{a.category}</span>
                  </div>
                </div>
                <p className="sc-desc">{a.desc}</p>
                <div className="sc-act">
                  {inst ? (
                    <>
                      <Button variant="text" className="danger" icon="delete" onClick={() => confirm({ title: 'アプリを削除', message: `「${a.name}」を削除します。`, confirmLabel: '削除', danger: true }).then(ok => { if (ok) uninstall(a.id); })}>削除</Button>
                      <Button variant="tonal" onClick={() => openApp(a.id)}>開く</Button>
                    </>
                  ) : (
                    <Button icon="download" onClick={() => install(a.id)}>インストール</Button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
