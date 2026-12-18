import { useState } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { BUILTIN_APPS, THEMES, WIDGET_IDS, WIDGET_META } from '../data/catalog';
import { Button, Icon } from './Controls';
import { PinEntry } from './PinEntry';
import { Switch } from '../sheets/Sheets';
import { makePin } from '../lib/pin';
import { EASE, DUR } from '../lib/motion';
import type { Mode, PerfMode, PinState, ThemeId, WidgetId } from '../types';

const INSTALLABLE = BUILTIN_APPS.filter(a => !a.system && a.category !== 'メディア');

// 手順（順番を変えるときは STEP を参照して直してください）
const STEP = { welcome: 0, theme: 1, motion: 2, widgets: 3, apps: 4, pin: 5, done: 6 } as const;
const LAST = STEP.done;

const PERF_OPTIONS: { id: PerfMode; name: string; desc: string; ms: number }[] = [
  { id: 'auto', name: '自動', desc: '端末の性能に合わせて調整します（おすすめ）', ms: 420 },
  { id: 'full', name: '標準', desc: 'すべてのアニメーションを滑らかに表示します', ms: 600 },
  { id: 'low', name: '軽量', desc: '動きを最小限にして、低スペックの端末でも軽く動作します', ms: 180 },
];

// 画面遷移: 次へ進むと右から、戻ると左から入る（Android の初期設定に近い動き）
const stepVariants: Variants = {
  enter: (d: number) => ({ x: d * 48, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d * -48, opacity: 0 }),
};

// 画面内の要素を少しずつ表示する
const listVariants: Variants = {
  center: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } },
};
const itemVariants: Variants = {
  enter: { opacity: 0, y: 12 },
  center: { opacity: 1, y: 0, transition: { duration: DUR.medium, ease: EASE.decelerate } },
};

function Head({ title, text }: { title: string; text?: string }) {
  return (
    <motion.div variants={itemVariants} className="su-head">
      <h1 className="su-title">{title}</h1>
      {text && <p className="su-text">{text}</p>}
    </motion.div>
  );
}

function CheckRow({ title, desc, checked, onToggle }: { title: string; desc?: string; checked: boolean; onToggle: () => void }) {
  return (
    <motion.button type="button" variants={itemVariants} className="su-row" role="checkbox" aria-checked={checked} onClick={onToggle}>
      <span className="su-row-text">
        <span className="su-row-title">{title}</span>
        {desc && <small>{desc}</small>}
      </span>
      <span className={`su-check ${checked ? 'on' : ''}`} aria-hidden="true">
        {checked && <Icon name="check" size={18} />}
      </span>
    </motion.button>
  );
}

export function Setup() {
  const { state, dispatch } = useAppState();
  const [step, setStep] = useState<number>(STEP.welcome);
  const [dir, setDir] = useState(1);
  const [theme, setTheme] = useState<ThemeId>(state.theme);
  const [mode, setMode] = useState<Mode>(state.mode);
  const [perf, setPerf] = useState<PerfMode>(state.perfMode);
  const [widgets, setWidgets] = useState<WidgetId[]>(['clock', 'notes']);
  const [apps, setApps] = useState<string[]>(() => INSTALLABLE.map(a => a.id).filter(id => state.installed.includes(id)));
  const [pinPhase, setPinPhase] = useState<'ask' | 'enter' | 'confirm'>('ask');
  const [pinFirst, setPinFirst] = useState('');
  const [pinObj, setPinObj] = useState<PinState | null>(null);
  const [pinError, setPinError] = useState('');
  const [pinShake, setPinShake] = useState(0);
  const [pinReset, setPinReset] = useState(0);
  const [previewKey, setPreviewKey] = useState(0);

  if (state.setupDone) return null;

  const go = (d: number, to?: number) => {
    setDir(d);
    setStep(s => Math.min(LAST, Math.max(0, to ?? s + d)));
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);

  const finish = () => {
    dispatch({ type: 'setTheme', theme });
    dispatch({ type: 'setMode', mode });
    dispatch({ type: 'setPerfMode', mode: perf });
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
    go(1, STEP.done);
    setPinPhase('ask');
  };

  const skipPin = () => {
    setPinObj(null);
    go(1, STEP.done);
  };

  const content: Record<number, JSX.Element> = {
    [STEP.welcome]: (
      <motion.div className="su-hero" variants={listVariants}>
        <motion.span className="su-logo" variants={itemVariants}>
          <motion.span className="su-logo-ring" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 1.08, 1], opacity: [0, 1, 1] }} transition={{ duration: 0.8, ease: EASE.standard }}>
            <Icon name="home" size={56} />
          </motion.span>
        </motion.span>
        <Head title="Workspace OS へようこそ" text="数ステップで、この端末の初期設定が終わります。あとから設定でいつでも変更できます。" />
      </motion.div>
    ),
    [STEP.theme]: (
      <motion.div variants={listVariants}>
        <Head title="テーマを選ぶ" text="色とダークモードを選択します。" />
        <motion.div className="su-swatches" variants={itemVariants}>
          {THEMES.map(t => {
            const on = theme === t.id;
            return (
              <button key={t.id} type="button" className="su-swatch" aria-pressed={on} aria-label={t.name} onClick={() => setTheme(t.id)}>
                <span className={`su-swatch-dot ${on ? 'on' : ''}`} style={{ background: t.color }}>
                  {on && <Icon name="check" size={22} />}
                </span>
                <small>{t.name}</small>
              </button>
            );
          })}
        </motion.div>
        <motion.div className="su-card" variants={itemVariants}>
          <div className="su-row su-row-static">
            <span className="su-row-text">
              <span className="su-row-title">ダークモード</span>
              <small>暗い背景で目の負担を減らします</small>
            </span>
            <Switch checked={mode === 'dark'} onChange={c => setMode(c ? 'dark' : 'light')} />
          </div>
        </motion.div>
      </motion.div>
    ),
    [STEP.motion]: (
      <motion.div variants={listVariants}>
        <Head title="アニメーション" text="画面の動きの滑らかさを選びます。下のプレビューで確認できます。" />
        <motion.div className="su-card" variants={itemVariants}>
          {PERF_OPTIONS.map(o => {
            const on = perf === o.id;
            return (
              <button
                key={o.id}
                type="button"
                className={`su-row ${on ? 'on' : ''}`}
                aria-pressed={on}
                onClick={() => {
                  setPerf(o.id);
                  setPreviewKey(k => k + 1);
                }}
              >
                <span className="su-row-text">
                  <span className="su-row-title">{o.name}</span>
                  <small>{o.desc}</small>
                </span>
                <span className={`su-radio ${on ? 'on' : ''}`} aria-hidden="true" />
              </button>
            );
          })}
        </motion.div>
        <motion.div className="su-preview" variants={itemVariants} aria-hidden="true">
          <motion.span
            key={`${previewKey}-${perf}`}
            className="su-preview-dot"
            initial={{ x: 0 }}
            animate={{ x: ['0%', '100%', '0%'] }}
            transition={{ duration: (PERF_OPTIONS.find(o => o.id === perf)?.ms ?? 420) / 1000 * 2, ease: EASE.standard, repeat: 1 }}
          />
        </motion.div>
      </motion.div>
    ),
    [STEP.widgets]: (
      <motion.div variants={listVariants}>
        <Head title="ウィジェット" text="ホームに表示するウィジェットを選びます。" />
        <motion.div className="su-card" variants={itemVariants}>
          {WIDGET_IDS.map(id => (
            <CheckRow key={id} title={WIDGET_META[id].name} desc={WIDGET_META[id].desc} checked={widgets.includes(id)} onToggle={() => setWidgets(w => toggle(w, id))} />
          ))}
        </motion.div>
      </motion.div>
    ),
    [STEP.apps]: (
      <motion.div variants={listVariants}>
        <Head title="アプリ" text="ホームに追加するアプリを選びます。" />
        <motion.div className="su-card su-card-scroll" variants={itemVariants}>
          {INSTALLABLE.map(a => (
            <CheckRow key={a.id} title={a.name} desc={a.desc} checked={apps.includes(a.id)} onToggle={() => setApps(v => toggle(v, a.id))} />
          ))}
        </motion.div>
      </motion.div>
    ),
    [STEP.pin]: (
      <motion.div className="su-pin" variants={listVariants}>
        {pinPhase === 'ask' ? (
          <>
            <motion.div variants={itemVariants}>
              <Head title="画面ロック" text="PIN（4〜6桁）を設定すると、起動時と一定時間の後に画面がロックされます。" />
            </motion.div>
            <motion.div className="su-actions" variants={itemVariants}>
              <Button icon="pin" onClick={() => setPinPhase('enter')}>PINを設定</Button>
              <Button variant="text" onClick={skipPin}>あとで設定</Button>
            </motion.div>
          </>
        ) : (
          <PinEntry
            title={pinPhase === 'enter' ? '新しいPINを入力（4〜6桁）' : 'もう一度入力'}
            error={pinError}
            shake={pinShake}
            resetKey={pinReset}
            onComplete={pinPhase === 'enter' ? onPinEnter : onPinConfirm}
          />
        )}
      </motion.div>
    ),
    [STEP.done]: (
      <motion.div className="su-hero" variants={listVariants}>
        <motion.span className="su-logo done" variants={itemVariants}>
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}>
            <Icon name="check" size={56} />
          </motion.span>
        </motion.span>
        <Head title="準備ができました" text={pinObj ? 'PINでロックされます。' : 'PINは設定されていません。あとから設定できます。'} />
      </motion.div>
    ),
  };

  const isPin = step === STEP.pin;
  const isFirst = step === STEP.welcome;
  const isDone = step === STEP.done;
  const progress = ((step + 1) / (LAST + 1)) * 100;

  return (
    <div className="setup su-root" role="dialog" aria-modal="true" aria-label="初期設定">
      <div className="su-progress" role="progressbar" aria-valuemin={1} aria-valuemax={LAST + 1} aria-valuenow={step + 1}>
        <motion.span className="su-progress-bar" animate={{ width: `${progress}%` }} transition={{ duration: DUR.medium, ease: EASE.standard }} />
      </div>

      <div className="su-body">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section key={step} className="su-step" custom={dir} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={{ duration: DUR.medium, ease: EASE.decelerate }}>
            {content[step]}
          </motion.section>
        </AnimatePresence>
      </div>

      {!isPin && (
        <footer className="su-foot">
          {isFirst || isDone ? <span /> : (
            <Button variant="text" onClick={() => go(-1)}>戻る</Button>
          )}
          {isDone ? (
            <Button className="su-next" onClick={finish}>使い始める</Button>
          ) : (
            <Button className="su-next" onClick={() => go(1)}>{isFirst ? 'はじめる' : '次へ'}</Button>
          )}
        </footer>
      )}
      {isPin && pinPhase === 'ask' && (
        <footer className="su-foot">
          <Button variant="text" onClick={() => go(-1)}>戻る</Button>
          <span />
        </footer>
      )}
    </div>
  );
}
