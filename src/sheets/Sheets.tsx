import { motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { useAppActions } from '../state/useAppActions';
import { withViewTransition } from '../lib/transition';
import { AppIcon, Icon } from '../components/Controls';
import { THEMES, WIDGET_IDS, WIDGET_META } from '../data/catalog';
import { WIDGET_BODY } from '../home/widgets';

export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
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
