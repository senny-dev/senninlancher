import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { appById, installedOrdered, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { useAppActions } from '../state/useAppActions';
import { withViewTransition } from '../lib/transition';
import { uid } from '../lib/format';
import { AppIcon, Button, Icon } from '../components/Controls';
import { PICK_COLORS, PICK_ICONS, THEMES, WIDGET_IDS, WIDGET_META } from '../data/catalog';
import { WIDGET_BODY } from '../home/widgets';
import type { AppDef } from '../types';

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}>
      <motion.span layout className="switch-knob" transition={{ type: 'spring', stiffness: 600, damping: 36 }} />
    </button>
  );
}

export function ThemeSheet() {
  const { state, dispatch } = useAppState();
  return (
    <>
      <h3 className="st">テーマ</h3>
      <p className="ss">配色とダークモードを変更します</p>
      <div className="swatches">
        {THEMES.map(t => {
          const on = state.theme === t.id;
          return (
            <motion.button
              key={t.id}
              type="button"
              className="swatch-wrap"
              aria-pressed={on}
              whileTap={{ scale: 0.9 }}
              onClick={() => withViewTransition(() => dispatch({ type: 'setTheme', theme: t.id }))}
            >
              <span className="swatch" style={{ background: t.color }}>
                {on && <motion.span layoutId="theme-ring" className="swatch-ring" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                {on && <Icon name="check" />}
              </span>
              <span>{t.name}</span>
            </motion.button>
          );
        })}
      </div>
      <div className="switch-row">
        <span>ダークモード</span>
        <Switch checked={state.mode === 'dark'} onChange={c => withViewTransition(() => dispatch({ type: 'setMode', mode: c ? 'dark' : 'light' }))} />
      </div>
      <div className="switch-row">
        <span>アニメーションの軽量化</span>
      </div>
      <div className="chips">
        {(['auto', 'low', 'full'] as const).map(m => (
          <button key={m} type="button" className={`chip ${state.perfMode === m ? 'sel' : ''}`} onClick={() => dispatch({ type: 'setPerfMode', mode: m })}>
            {m === 'auto' ? '自動' : m === 'low' ? '軽量' : '標準'}
          </button>
        ))}
      </div>
    </>
  );
}

export function AddShortcutSheet() {
  const { dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [desc, setDesc] = useState('');
  const [icon, setIcon] = useState(PICK_ICONS[0]);
  const [color, setColor] = useState(PICK_COLORS[0]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    const u = url.trim();
    if (!n || !/^https?:\/\//i.test(u)) {
      notify('https:// から始まるURLを入力してください');
      return;
    }
    const app: AppDef = { id: uid('c'), name: n, url: u, desc: desc.trim() || u, icon, color, category: 'ショートカット' };
    dispatch({ type: 'addShortcut', app });
    closeSheet();
    notify(`「${n}」を追加しました`);
  };

  return (
    <form className="form" noValidate onSubmit={submit}>
      <h3 className="st">ショートカット追加</h3>
      <p className="ss">Webサイトをホーム画面に追加します</p>
      <label className="lbl">
        名前
        <input className="field" value={name} maxLength={24} placeholder="例: Google" onChange={e => setName(e.target.value)} />
      </label>
      <label className="lbl">
        URL
        <input className="field" inputMode="url" value={url} placeholder="https://example.com" onChange={e => setUrl(e.target.value)} />
      </label>
      <label className="lbl">
        説明
        <input className="field" value={desc} maxLength={60} placeholder="任意" onChange={e => setDesc(e.target.value)} />
      </label>
      <span className="lbl">アイコン</span>
      <div className="picks">
        {PICK_ICONS.map(i => (
          <motion.button key={i} type="button" className={`pick ${i === icon ? 'on' : ''}`} aria-label={i} whileTap={{ scale: 0.88 }} onClick={() => setIcon(i)}>
            <Icon name={i} />
          </motion.button>
        ))}
      </div>
      <span className="lbl">カラー</span>
      <div className="picks">
        {PICK_COLORS.map(c => (
          <motion.button key={c} type="button" className={`dot ${c === color ? 'on' : ''}`} aria-label={c} style={{ background: c }} whileTap={{ scale: 0.88 }} onClick={() => setColor(c)} />
        ))}
      </div>
      <div className="row end">
        <Button variant="text" onClick={closeSheet}>キャンセル</Button>
        <Button type="submit">追加</Button>
      </div>
    </form>
  );
}

export function AppActionSheet({ id }: { id: string }) {
  const { state } = useAppState();
  const { closeSheet, confirm } = useUi();
  const { uninstall } = useAppActions();
  const app = appById(state, id);
  if (!app) return null;
  return (
    <>
      <div className="sheet-head">
        <AppIcon icon={app.icon} color={app.color} size={52} />
        <div>
          <div className="st">{app.name}</div>
          <div className="ss">{app.category}</div>
        </div>
      </div>
      {!app.system && (
        <motion.button
          type="button"
          className="sheet-item danger"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            closeSheet();
            confirm({ title: app.url ? 'ショートカットを削除' : 'アプリを削除', message: `「${app.name}」を削除します。`, confirmLabel: '削除', danger: true }).then(ok => {
              if (ok) uninstall(id);
            });
          }}
        >
          <Icon name="delete" />
          {app.url ? 'ショートカットを削除' : 'アンインストール'}
        </motion.button>
      )}
    </>
  );
}

export function AppSwitcherSheet() {
  const { state } = useAppState();
  const { recent, closeSheet, openApp } = useUi();
  const pool = [...recent, ...installedOrdered(state).filter(id => !recent.includes(id))].filter(id => state.installed.includes(id));
  const apps = pool
    .map(id => appById(state, id))
    .filter((a): a is AppDef => a !== undefined && !a.url)
    .slice(0, 12);
  return (
    <>
      <h3 className="st">アプリを切り替え</h3>
      <p className="ss">最近使ったアプリ</p>
      <div className="switcher-list">
        {apps.map((a, i) => (
          <motion.button
            key={a.id}
            type="button"
            className="switcher-item"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              closeSheet();
              openApp(a.id);
            }}
          >
            <AppIcon icon={a.icon} color={a.color} size={38} />
            <span>{a.name}</span>
          </motion.button>
        ))}
      </div>
    </>
  );
}

export function WidgetPickerSheet() {
  const { state, dispatch } = useAppState();
  const { closeSheet } = useUi();
  const available = WIDGET_IDS.filter(id => !state.widgets.includes(id));
  return (
    <>
      <h3 className="st">ウィジェットを追加</h3>
      <p className="ss">ホームに表示する情報を選びます</p>
      <div className="picker-list">
        {available.length === 0 && <p className="empty">追加できるウィジェットはありません</p>}
        {available.map(id => {
          const Body = WIDGET_BODY[id];
          return (
            <motion.button
              key={id}
              type="button"
              className="picker-item"
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                dispatch({ type: 'addWidget', id });
                closeSheet();
              }}
            >
              <span className="picker-preview" aria-hidden="true">
                <span className="picker-scale">
                  <span className={`widget w-${id}`}>
                    <Body />
                  </span>
                </span>
              </span>
              <span className="picker-row">
                <span className="picker-text">
                  <b>{WIDGET_META[id].name}</b>
                  <small>{WIDGET_META[id].desc}</small>
                </span>
                <Icon name="add_circle" />
              </span>
            </motion.button>
          );
        })}
      </div>
    </>
  );
}
