import { useState } from 'react';
import { motion } from 'motion/react';
import { useLock } from '../state/LockContext';
import { PinEntry } from '../components/PinEntry';
import { checkPin, makePin } from '../lib/pin';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon } from '../components/Controls';
import { Switch } from '../sheets/Sheets';
import type { PerfMode } from '../types';
import { THEMES } from '../data/catalog';
import { withViewTransition } from '../lib/transition';

const PERF_LABEL: Record<PerfMode, string> = { auto: '自動', low: '軽量', full: '標準' };

type PinMode = 'set' | 'change' | 'remove';

function PinSheet({ mode }: { mode: PinMode }) {
  const { state, dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  const pin = state.pin;
  const [phase, setPhase] = useState<'verify' | 'enter' | 'confirm'>(pin && mode !== 'set' ? 'verify' : 'enter');
  const [first, setFirst] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [reset, setReset] = useState(0);

  const fail = (msg: string) => {
    setError(msg);
    setShake(s => s + 1);
    setReset(k => k + 1);
  };

  const onVerify = async (v: string) => {
    if (!pin || !(await checkPin(v, pin))) return fail('PINが違います');
    if (mode === 'remove') {
      dispatch({ type: 'setPin', pin: null });
      notify('PINを解除しました');
      closeSheet();
      return;
    }
    setError('');
    setPhase('enter');
    setReset(k => k + 1);
  };

  const onEnter = (v: string) => {
    setFirst(v);
    setError('');
    setPhase('confirm');
    setReset(k => k + 1);
  };

  const onConfirm = async (v: string) => {
    if (v !== first) {
      fail('PINが一致しません');
      setPhase('enter');
      return;
    }
    dispatch({ type: 'setPin', pin: await makePin(v) });
    notify('PINを設定しました');
    closeSheet();
  };

  const title = mode === 'remove' ? 'PINを解除' : mode === 'change' ? 'PINを変更' : 'PINを設定';
  const hint = phase === 'verify' ? '現在のPINを入力' : phase === 'enter' ? '新しいPINを入力（4〜6桁）' : 'もう一度入力';
  return (
    <>
      <h3 className="st">{title}</h3>
      <PinEntry
        title={hint}
        autoLen={phase === 'verify' && pin ? pin.len : undefined}
        error={error}
        shake={shake}
        resetKey={reset}
        onComplete={phase === 'verify' ? onVerify : phase === 'enter' ? onEnter : onConfirm}
      />
    </>
  );
}

export function SettingsApp() {
  const { state, dispatch } = useAppState();
  const { confirm, notify, openSheet } = useUi();
  const { lock } = useLock();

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
        <h2 className="settings-title">セキュリティ</h2>
        <div className="settings-card">
          <div className="settings-row">
            <div className="grow">
              <span>画面ロック（PIN）</span>
              <small>{state.pin ? `${state.pin.len}桁のPINで保護されています` : 'PINを設定すると、起動時と一定時間の後にロックされます'}</small>
            </div>
          </div>
          {state.pin ? (
            <>
              <div className="settings-row">
                <span className="grow">PINを変更</span>
                <Button variant="text" onClick={() => openSheet(<PinSheet mode="change" />)}>変更</Button>
              </div>
              <div className="settings-row">
                <span className="grow">PINを解除</span>
                <Button variant="text" className="danger" onClick={() => openSheet(<PinSheet mode="remove" />)}>解除</Button>
              </div>
              <div className="settings-row">
                <span className="grow">今すぐロック</span>
                <Button variant="text" onClick={lock}>ロック</Button>
              </div>
              <div className="settings-row">
                <span className="grow">自動ロックまでの時間</span>
              </div>
              <div className="chips settings-chips">
                {[{ s: 0, l: 'なし' }, { s: 60, l: '1分' }, { s: 300, l: '5分' }, { s: 900, l: '15分' }].map(o => (
                  <button key={o.s} type="button" className={`chip ${state.autoLock === o.s ? 'sel' : ''}`} onClick={() => dispatch({ type: 'setAutoLock', seconds: o.s })}>
                    {o.l}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="settings-row">
              <span className="grow">PINを設定</span>
              <Button variant="text" onClick={() => openSheet(<PinSheet mode="set" />)}>設定</Button>
            </div>
          )}
        </div>
      </section>

      <section className="settings-group">
        <h2 className="settings-title">ホーム</h2>
        <div className="settings-card">
          <div className="settings-row">
            <span className="grow">アプリの並び順をリセット</span>
            <Button variant="text" onClick={() => dispatch({ type: 'setHomeOrder', order: null })}>リセット</Button>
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
