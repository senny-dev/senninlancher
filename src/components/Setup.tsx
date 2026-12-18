import { useState } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { BUILTIN_APPS, THEMES, WIDGET_IDS, WIDGET_META } from '../data/catalog';
import { Button, Icon } from './Controls';
import { Checkbox } from './Forms';
import { PinEntry } from './PinEntry';
import { Switch } from '../sheets/Sheets';
import { makePin } from '../lib/pin';
import { enter } from '../lib/motion';
import type { Mode, PinState, ThemeId, WidgetId } from '../types';

const INSTALLABLE = BUILTIN_APPS.filter(a => !a.system && a.category !== 'メディア');
const LAST = 5;

const slide: Variants = {
  enter: (d: number) => ({ x: d * 40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d * -40, opacity: 0 }),
};

export function Setup() {
  const { state, dispatch } = useAppState();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [theme, setTheme] = useState<ThemeId>(state.theme);
  const [mode, setMode] = useState<Mode>(state.mode);
  const [widgets, setWidgets] = useState<WidgetId[]>(['clock', 'notes']);
  const [apps, setApps] = useState<string[]>(() => INSTALLABLE.map(a => a.id).filter(id => state.installed.includes(id)));
  const [pinPhase, setPinPhase] = useState<'ask' | 'enter' | 'confirm'>('ask');
  const [pinFirst, setPinFirst] = useState('');
  const [pinObj, setPinObj] = useState<PinState | null>(null);
  const [pinError, setPinError] = useState('');
  const [pinShake, setPinShake] = useState(0);
  const [pinReset, setPinReset] = useState(0);

  if (state.setupDone) return null;

  const go = (d: number) => {
    setDir(d);
    setStep(s => Math.min(LAST, Math.max(0, s + d)));
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);

  const finish = () => {
    dispatch({ type: 'setTheme', theme });
    dispatch({ type: 'setMode', mode });
    state.widgets.forEach(id => {
      if (!widgets.includes(id)) dispatch({ type: 'removeWidget', id });
    });
    widgets.forEach(id => dispatch({ type: 'addWidget', id }));
    INSTALLABLE.forEach(a => {
      if (apps.includes(a.id)) dispatch({ type: 'install', id: a.id });
      else dispatch({ type: 'uninstall', id: a.id });
    });
    dispatch({ type: 'setPin', pin: pinObj });
    dispatch({ type: 'finishSetup' });
  };

  const onPinEnter = (v: string) => {
    setPinFirst(v);
    setPinPhase('confirm');
    setPinError('');
    setPinReset(k => k + 1);
  };

  const onPinConfirm = async (v: string) => {
    if (v !== pinFirst) {
      setPinError('PINが一致しません。もう一度入力してください');
      setPinShake(s => s + 1);
      setPinReset(k => k + 1);
      setPinPhase('enter');
      return;
    }
    setPinObj(await makePin(v));
    setDir(1);
    setStep(4);
    setPinPhase('ask');
  };

  const content = [
    <div className="setup-hero" key="welcome">
      <span className="setup-mark">
        <Icon name="home" size={56} />
      </span>
      <h1 className="setup-title">Workspace OS へようこそ</h1>
      <p className="sub setup-text">かんたんな初期設定で、すぐに使い始められます。あとから設定でいつでも変えられます。</p>
    </div>,
    <div key="theme">
      <h1 className="setup-title">見た目を選ぶ</h1>
      <p className="sub setup-text">テーマの色とダークモードを選びます。</p>
      <div className="swatches">
        {THEMES.map(t => (
          <button key={t.id} type="button" className="swatch-wrap" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
            <span className="swatch" style={{ background: t.color }}>
              {theme === t.id && <Icon name="check" />}
            </span>
            <span>{t.name}</span>
          </button>
        ))}
      </div>
      <div className="settings-card">
        <div className="settings-row">
          <span className="grow">ダークモード</span>
          <Switch checked={mode === 'dark'} onChange={c => setMode(c ? 'dark' : 'light')} />
        </div>
      </div>
    </div>,
    <div key="widgets">
      <h1 className="setup-title">ウィジェット</h1>
      <p className="sub setup-text">ホームに表示するウィジェットを選びます。</p>
      <div className="settings-card">
        {WIDGET_IDS.map(id => (
          <div key={id} className="settings-row">
            <div className="grow">
              <span>{WIDGET_META[id].name}</span>
              <small>{WIDGET_META[id].desc}</small>
            </div>
            <Checkbox checked={widgets.includes(id)} onChange={() => setWidgets(w => toggle(w, id))} label="" />
          </div>
        ))}
      </div>
    </div>,
    <div key="apps">
      <h1 className="setup-title">アプリ</h1>
      <p className="sub setup-text">ホームに追加するアプリを選びます。</p>
      <div className="settings-card">
        {INSTALLABLE.map(a => (
          <div key={a.id} className="settings-row">
            <div className="grow">
              <span>{a.name}</span>
              <small>{a.desc}</small>
            </div>
            <Checkbox checked={apps.includes(a.id)} onChange={() => setApps(v => toggle(v, a.id))} label="" />
          </div>
        ))}
      </div>
    </div>,
    <div key="pin" className="setup-pin">
      {pinPhase === 'ask' && (
        <div className="setup-hero">
          <span className="setup-mark">
            <Icon name="lock" size={48} />
          </span>
          <h1 className="setup-title">PINでロック</h1>
          <p className="sub setup-text">PIN（4〜6桁）を設定すると、起動時と一定時間の後に画面がロックされます。</p>
          <div className="setup-actions">
            <Button icon="pin" onClick={() => setPinPhase('enter')}>PINを設定する</Button>
            <Button variant="text" onClick={() => {
              setPinObj(null);
              setDir(1);
              setStep(4);
            }}>あとで設定する</Button>
            <Button variant="text" onClick={() => go(-1)}>戻る</Button>
          </div>
        </div>
      )}
      {pinPhase !== 'ask' && (
        <PinEntry
          title={pinPhase === 'enter' ? '新しいPINを入力（4〜6桁）' : 'もう一度入力'}
          error={pinError}
          shake={pinShake}
          resetKey={pinReset}
          onComplete={pinPhase === 'enter' ? onPinEnter : onPinConfirm}
        />
      )}
    </div>,
    <div className="setup-hero" key="done">
      <span className="setup-mark">
        <Icon name="check_circle" size={56} />
      </span>
      <h1 className="setup-title">準備ができました</h1>
      <p className="sub setup-text">{pinObj ? 'PINでロックされます。' : 'PINは設定されていません。あとから設定できます。'}</p>
    </div>,
  ];

  return (
    <div className="setup" role="dialog" aria-modal="true" aria-label="初期設定">
      <div className="setup-progress" aria-hidden="true">
        {content.map((_, i) => (
          <span key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>
      <div className="setup-body">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section key={step} className="setup-step" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={enter}>
            {content[step]}
          </motion.section>
        </AnimatePresence>
      </div>
      {step !== 4 && (
        <div className="setup-foot">
          {step > 0 ? <Button variant="text" onClick={() => go(-1)}>戻る</Button> : <span />}
          {step < LAST ? (
            <Button onClick={() => go(1)}>{step === 0 ? 'はじめる' : '次へ'}</Button>
          ) : (
            <Button onClick={finish}>使い始める</Button>
          )}
        </div>
      )}
    </div>
  );
}
