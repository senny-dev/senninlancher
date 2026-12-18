import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon } from '../components/Controls';
import { Switch } from '../sheets/Sheets';
import type { PerfMode } from '../types';
import { THEMES } from '../data/catalog';
import { withViewTransition } from '../lib/transition';

const PERF_LABEL: Record<PerfMode, string> = { auto: '自動', low: '軽量', full: '標準' };

export function SettingsApp() {
  const { state, dispatch } = useAppState();
  const { confirm, notify } = useUi();

  const resetAll = async () => {
    const ok = await confirm({ title: 'すべてのデータを消去', message: 'アプリ、ウィジェット、メモ、ファイル、開発したアプリがすべて消えます。元に戻せません。', confirmLabel: '消去', danger: true });
    if (!ok) return;
    dispatch({ type: 'reset' });
    notify('データを消去しました');
  };

  const removeAllWidgets = async () => {
    if (!state.widgets.length) return;
    const ok = await confirm({ title: 'ウィジェットを削除', message: 'ホームのウィジェットをすべて削除します。', confirmLabel: '削除', danger: true });
    if (!ok) return;
    state.widgets.forEach(id => dispatch({ type: 'removeWidget', id }));
  };

  return (
    <div className="settings">
      <section className="settings-group">
        <h2 className="settings-title">外観</h2>
        <div className="settings-card">
          <div className="swatches settings-swatches">
            {THEMES.map(t => {
              const on = state.theme === t.id;
              return (
                <motion.button key={t.id} type="button" className="swatch-wrap" aria-pressed={on} whileTap={{ scale: 0.9 }} onClick={() => withViewTransition(() => dispatch({ type: 'setTheme', theme: t.id }))}>
                  <span className="swatch" style={{ background: t.color }}>
                    {on && <Icon name="check" />}
                  </span>
                  <span>{t.name}</span>
                </motion.button>
              );
            })}
          </div>
          <div className="settings-row">
            <span className="grow">ダークモード</span>
            <Switch checked={state.mode === 'dark'} onChange={c => withViewTransition(() => dispatch({ type: 'setMode', mode: c ? 'dark' : 'light' }))} />
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2 className="settings-title">パフォーマンス</h2>
        <div className="settings-card">
          <div className="settings-row">
            <div className="grow">
              <span>アニメーション</span>
              <small>低スペックの端末では「軽量」にしてください</small>
            </div>
          </div>
          <div className="chips settings-chips">
            {(['auto', 'low', 'full'] as const).map(m => (
              <button key={m} type="button" className={`chip ${state.perfMode === m ? 'sel' : ''}`} onClick={() => dispatch({ type: 'setPerfMode', mode: m })}>
                {PERF_LABEL[m]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2 className="settings-title">ホーム</h2>
        <div className="settings-card">
          <div className="settings-row">
            <span className="grow">アプリの並び順をリセット</span>
            <Button variant="text" onClick={() => dispatch({ type: 'setAppOrder', order: [] })}>リセット</Button>
          </div>
          <div className="settings-row">
            <span className="grow">ウィジェットをすべて削除</span>
            <Button variant="text" className="danger" onClick={removeAllWidgets}>削除</Button>
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2 className="settings-title">データ</h2>
        <div className="settings-card">
          <div className="settings-row">
            <span className="grow">すべてのデータを消去</span>
            <Button variant="text" className="danger" onClick={resetAll}>消去</Button>
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2 className="settings-title">情報</h2>
        <div className="settings-card">
          <div className="settings-row">
            <span className="grow">Workspace OS</span>
            <span className="sub">2.0.0</span>
          </div>
        </div>
      </section>
    </div>
  );
}
