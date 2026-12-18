import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BUILTIN_APPS, STORE_CATEGORIES } from '../data/catalog';
import { APP_FEATURES } from '../data/features';
import { useAppState } from '../state/AppStateContext';
import { useAppActions } from '../state/useAppActions';
import { useUi } from '../state/UiContext';
import { AppIcon, Button, Icon, IconButton } from '../components/Controls';
import type { AppDef } from '../types';

function AppDetail({ app, onBack }: { app: AppDef; onBack: () => void }) {
  const { state } = useAppState();
  const { install, uninstall } = useAppActions();
  const { openApp, confirm } = useUi();
  const installed = state.installed.includes(app.id);
  const builtin = BUILTIN_APPS.some(b => b.id === app.id);
  const features = APP_FEATURES[app.id] ?? [];
  const kind = app.system ? 'システム' : app.url ? 'ショートカット' : builtin ? '標準アプリ' : '開発したアプリ';

  return (
    <div className="store-detail">
      <div className="row">
        <IconButton icon="arrow_back" label="ストアに戻る" onClick={onBack} />
      </div>
      <div className="detail-hero">
        <AppIcon icon={app.icon} color={app.color} size={96} />
        <h1 className="detail-name">{app.name}</h1>
        <span className="tag">{app.category}</span>
        <p className="sub detail-desc">{app.desc}</p>
        <div className="detail-actions">
          {installed ? (
            <>
              <Button icon="open_in_new" onClick={() => openApp(app.id)}>開く</Button>
              {!app.system && (
                <Button
                  variant="outlined"
                  icon="delete"
                  onClick={() =>
                    confirm({ title: 'アプリを削除', message: `「${app.name}」をホームから削除します。`, confirmLabel: '削除', danger: true }).then(ok => {
                      if (ok) uninstall(app.id);
                    })
                  }
                >
                  削除
                </Button>
              )}
            </>
          ) : (
            <Button icon="download" onClick={() => install(app.id)}>インストール</Button>
          )}
        </div>
      </div>
      {features.length > 0 && (
        <section className="detail-section">
          <h2 className="settings-title">主な機能</h2>
          <ul className="feature-list">
            {features.map(f => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="detail-section">
        <h2 className="settings-title">情報</h2>
        <dl className="info-list">
          <dt>種類</dt>
          <dd>{kind}</dd>
          <dt>カテゴリ</dt>
          <dd>{app.category}</dd>
          <dt>ホーム</dt>
          <dd>{installed ? '追加済み' : '未追加'}</dd>
        </dl>
      </section>
    </div>
  );
}

export function StoreApp() {
  const { state } = useAppState();
  const { install, uninstall } = useAppActions();
  const { openApp, confirm } = useUi();
  const [category, setCategory] = useState('すべて');
  const [query, setQuery] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();

  const all: AppDef[] = [...BUILTIN_APPS, ...state.custom.filter(c => !BUILTIN_APPS.some(b => b.id === c.id))];
  const detail = detailId ? all.find(a => a.id === detailId) : undefined;
  if (detail) return <AppDetail app={detail} onBack={() => setDetailId(null)} />;

  const list = all.filter(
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
        <input type="search" value={query} placeholder="アプリを検索" aria-label="アプリを検索" autoComplete="off" onChange={e => setQuery(e.target.value)} />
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
              <motion.article
                key={a.id}
                layout
                className="sc sc-link"
                role="button"
                tabIndex={0}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92 }}
                onClick={() => setDetailId(a.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter') setDetailId(a.id);
                }}
              >
                <div className="sc-top">
                  <AppIcon icon={a.icon} color={a.color} size={52} />
                  <div>
                    <b className="sc-name">{a.name}</b>
                    <span className="tag">{a.category}</span>
                  </div>
                </div>
                <p className="sc-desc">{a.desc}</p>
                <div className="sc-act" onClick={e => e.stopPropagation()}>
                  {inst ? (
                    <>
                      <Button
                        variant="text"
                        className="danger"
                        icon="delete"
                        onClick={() =>
                          confirm({ title: 'アプリを削除', message: `「${a.name}」を削除します。`, confirmLabel: '削除', danger: true }).then(ok => {
                            if (ok) uninstall(a.id);
                          })
                        }
                      >
                        削除
                      </Button>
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
