import { useEffect, useRef, useState } from 'react';
import { deleteBlob, putBlob } from '../lib/db';
import { LOCK_WALLPAPER_BLOB, WALLPAPER_BLOB } from '../components/WallpaperLayer';
import { clearNotices, pushNotice } from '../lib/notices';
import { appById } from '../state/AppStateContext';
import { PRESETS } from '../lib/wallpapers';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useLock } from '../state/LockContext';
import { PinEntry } from '../components/PinEntry';
import { checkPin, makePin } from '../lib/pin';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon } from '../components/Controls';
import { Switch } from '../sheets/Sheets';
import type { AppState, PerfMode, Wallpaper } from '../types';
import { THEMES } from '../data/catalog';
import { withViewTransition } from '../lib/transition';
import { EASE, DUR } from '../lib/motion';
import { getInstallPrompt, clearInstallPrompt } from '../lib/pwa';

type SubPage = 'appearance' | 'animation' | 'wallpaper' | 'security' | 'notify' | 'permissions' | 'screen' | 'navbar' | 'icons' | 'home' | 'data' | 'about';

const ITEMS: { id: SubPage; title: string; icon: string; color: string; desc: (s: AppState) => string }[] = [
  { id: 'appearance', title: '外観', icon: 'palette', color: '#a142f4', desc: s => `${THEMES.find(t => t.id === s.theme)?.name ?? ''}・${s.mode === 'dark' ? 'ダーク' : 'ライト'}` },
  { id: 'animation', title: 'アニメーション', icon: 'animation', color: '#34a853', desc: s => `動き: ${PERF_LABEL[s.perfMode]}` },
  { id: 'wallpaper', title: '背景', icon: 'wallpaper', color: '#4285f4', desc: () => 'プリセットまたは画像を選択' },
  { id: 'security', title: '画面ロック（PIN）', icon: 'lock', color: '#ea4335', desc: s => (s.pin ? `${s.pin.len}桁のPINで保護中` : '未設定') },
  { id: 'notify', title: '通知', icon: 'notifications', color: '#ea4335', desc: s => (s.notifyPermission === 'allowed' ? '許可しています' : s.notifyPermission === 'denied' ? 'オフ' : '未設定') },
  { id: 'permissions', title: 'アプリの権限', icon: 'shield', color: '#12b5cb', desc: s => `カメラ: ${s.cameraPermission === 'allowed' ? '許可' : s.cameraPermission === 'denied' ? '許可しない' : '未設定'}` },
  { id: 'screen', title: '大画面にする', icon: 'fullscreen', color: '#1a73e8', desc: () => '全画面で表示' },
  { id: 'navbar', title: 'ホームバーの厚さ', icon: 'height', color: '#7b1fa2', desc: s => NAV_LABEL[s.navBar] },
  { id: 'icons', title: 'アイコンのサイズ', icon: 'apps', color: '#fa7b17', desc: s => ICON_LABEL[s.iconSize] },
  { id: 'home', title: 'ホーム', icon: 'home', color: '#fbbc04', desc: () => 'アプリの並び順・ウィジェット' },
  { id: 'data', title: 'データ', icon: 'database', color: '#5f6368', desc: () => 'すべてのデータを消去' },
  { id: 'about', title: '情報', icon: 'info', color: '#5f6368', desc: () => 'Workspace OS 2.1.0' },
];

const pageSlide: Variants = {
  enter: (d: number) => ({ x: d * 32, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d * -32, opacity: 0 }),
};

const PERF_LABEL: Record<PerfMode, string> = { auto: '自動', low: '軽量', full: '標準' };
const NAV_LABEL: Record<'thin' | 'normal' | 'thick', string> = { thin: '薄い', normal: '標準', thick: '厚い' };
const ICON_LABEL: Record<'auto' | 'small' | 'normal' | 'large', string> = { auto: '自動（画面に合わせる）', small: '小', normal: '標準', large: '大' };

type WpTarget = 'home' | 'lock';

function WallpaperCard({ target }: { target: WpTarget }) {
  const { state, dispatch } = useAppState();
  const { notify } = useUi();
  const input = useRef<HTMLInputElement>(null);
  const linked = state.wallpaperLinked;
  const current = target === 'lock' && !linked ? state.lockWallpaper : state.wallpaper;
  const blobId = target === 'lock' && !linked ? LOCK_WALLPAPER_BLOB : WALLPAPER_BLOB;
  const set = (wallpaper: Wallpaper | null) =>
    dispatch(target === 'lock' && !linked ? { type: 'setLockWallpaper', wallpaper } : { type: 'setWallpaper', wallpaper });
  return (
    <div className="settings-card">
      <div className="wall-grid">
        {PRESETS.map(p => (
          <motion.button
            key={p.id}
            type="button"
            className={`wall-chip ${current?.type === 'preset' && current.id === p.id ? 'on' : ''}`}
            style={{ background: p.css }}
            aria-label={p.name}
            whileTap={{ scale: 0.92 }}
            onClick={() => set({ type: 'preset', id: p.id })}
          />
        ))}
      </div>
      <div className="settings-row">
        <span className="grow">画像を背景にする</span>
        <Button variant="tonal" icon="image" onClick={() => input.current?.click()}>画像を選ぶ</Button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={async e => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              await putBlob(blobId, f);
              set({ type: 'image', v: Date.now() });
              notify('背景を変更しました');
            } catch {
              notify('画像を保存できませんでした');
            }
          }}
        />
      </div>
      <div className="settings-row">
        <span className="grow">標準の背景に戻す</span>
        <Button variant="text" onClick={() => set(null)}>戻す</Button>
      </div>
    </div>
  );
}

/** 「同じ背景にするか、別々にするか」を決める下からのシート */
function WallpaperModeSheet() {
  const { state, dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  const [choice, setChoice] = useState<boolean>(state.wallpaperLinked);
  const options: { linked: boolean; title: string; desc: string }[] = [
    { linked: true, title: '同じ背景にする', desc: 'ホームとロック画面に同じ壁紙を使います' },
    { linked: false, title: '別々の背景にする', desc: 'ホームとロック画面それぞれに違う壁紙を設定できます' },
  ];
  return (
    <div className="form">
      <h3 className="st">背景の設定</h3>
      <p className="ss">ホームとロック画面の背景をどうしますか？</p>
      <div className="settings-card">
        {options.map(o => (
          <button key={String(o.linked)} type="button" className={`settings-option ${choice === o.linked ? 'on' : ''}`} aria-pressed={choice === o.linked} onClick={() => setChoice(o.linked)}>
            <span className="grow">
              <span>{o.title}</span>
              <small>{o.desc}</small>
            </span>
            <span className="radio" aria-hidden="true">{choice === o.linked && <Icon name="check" size={18} />}</span>
          </button>
        ))}
      </div>
      <div className="row end">
        <Button variant="text" onClick={closeSheet}>キャンセル</Button>
        <Button
          onClick={() => {
            dispatch({ type: 'setWallpaperLinked', linked: choice });
            notify(choice ? 'ホームとロック画面を同じ背景にしました' : 'ロック画面の背景を別に設定できます');
            closeSheet();
          }}
        >
          決定
        </Button>
      </div>
    </div>
  );
}

function WallpaperPage() {
  const { state } = useAppState();
  const { openSheet } = useUi();
  return (
    <>
      <div className="settings-card">
        <div className="settings-row">
          <div className="grow">
            <span>ホームとロック画面</span>
            <small>{state.wallpaperLinked ? '同じ背景を使っています' : '別々の背景を使っています'}</small>
          </div>
          <Button variant="tonal" onClick={() => openSheet(<WallpaperModeSheet />)}>変更</Button>
        </div>
      </div>
      {state.wallpaperLinked ? (
        <>
          <p className="settings-sub-label">ホームとロック画面</p>
          <WallpaperCard target="home" />
        </>
      ) : (
        <>
          <p className="settings-sub-label">ホーム画面の背景</p>
          <WallpaperCard target="home" />
          <p className="settings-sub-label">ロック画面の背景</p>
          <WallpaperCard target="lock" />
        </>
      )}
    </>
  );
}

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

function PageHead({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="st-head">
      <motion.button type="button" className="icon-btn" aria-label="設定一覧に戻る" whileTap={{ scale: 0.9 }} onClick={onBack}>
        <Icon name="arrow_back" />
      </motion.button>
      <h2>{title}</h2>
    </header>
  );
}

function AppearancePage() {
  const { state, dispatch } = useAppState();
  return (
    <div className="settings-card">
      <div className="settings-row settings-row-label">
        <span className="grow">テーマ色</span>
      </div>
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
  );
}

const PERF_DESC: Record<PerfMode, string> = {
  auto: '端末の性能に合わせて自動で調整します',
  low: '動きを減らし、低スペックの端末でも軽く動作します',
  full: 'すべてのアニメーションを滑らかに表示します',
};

function AnimationPage() {
  const { state, dispatch } = useAppState();
  return (
    <div className="settings-card">
      {(['auto', 'low', 'full'] as const).map(m => {
        const on = state.perfMode === m;
        return (
          <button key={m} type="button" className={`settings-option ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => dispatch({ type: 'setPerfMode', mode: m })}>
            <span className="grow">
              <span>{PERF_LABEL[m]}</span>
              <small>{PERF_DESC[m]}</small>
            </span>
            <span className="radio" aria-hidden="true">{on && <Icon name="check" size={18} />}</span>
          </button>
        );
      })}
    </div>
  );
}

function SecurityPage() {
  const { state, dispatch } = useAppState();
  const { openSheet } = useUi();
  const { lock } = useLock();
  return (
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
          <div className="settings-row settings-row-label">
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
  );
}

function NotifyPage() {
  const { state, dispatch } = useAppState();
  const { notify } = useUi();
  const on = state.notifyPermission === 'allowed';
  const apps = state.installed.map(id => appById(state, id)).filter((a): a is NonNullable<typeof a> => !!a && a.id !== 'store');
  const appLabel = (v: boolean | undefined) => (v === true ? '許可' : v === false ? '許可しない' : '未設定');
  return (
    <>
      <div className="settings-card">
        <div className="settings-row">
          <div className="grow">
            <span>通知を許可</span>
            <small>オフにすると、どのアプリからも通知が出なくなります</small>
          </div>
          <Switch
            checked={on}
            onChange={c => {
              dispatch({ type: 'setNotifyPermission', permission: c ? 'allowed' : 'denied' });
              notify(c ? '通知を許可しました' : '通知をオフにしました');
            }}
          />
        </div>
        <div className="settings-row">
          <div className="grow">
            <span>テスト送信</span>
            <small>通知の見え方を確認します</small>
          </div>
          <Button
            variant="tonal"
            disabled={!on}
            onClick={() => pushNotice({ appId: 'settings', title: 'テスト通知', body: 'これは通知のテストです' })}
          >
            送信
          </Button>
        </div>
      </div>
      <p className="settings-sub-label">アプリごとの通知</p>
      <div className="settings-card">
        {apps.map(a => (
          <div key={a.id} className="settings-row">
            <div className="grow">
              <span>{a.name}</span>
              <small>{appLabel(state.notifyApps[a.id])}</small>
            </div>
            <Switch checked={state.notifyApps[a.id] === true} onChange={c => dispatch({ type: 'setNotifyApp', id: a.id, on: c })} />
          </div>
        ))}
      </div>
      <div className="settings-card">
        <div className="settings-row">
          <span className="grow">通知をすべて消去</span>
          <Button variant="text" onClick={() => clearNotices()}>消去</Button>
        </div>
      </div>
    </>
  );
}

function PermissionsPage() {
  const { state, dispatch } = useAppState();
  const { notify } = useUi();
  return (
    <>
      <p className="settings-sub-label">カメラ</p>
      <div className="settings-card">
        <div className="settings-row">
          <div className="grow">
            <span>カメラを許可</span>
            <small>{state.cameraPermission === 'allowed' ? '許可しています' : state.cameraPermission === 'denied' ? '許可していません' : '未設定（カメラを開くと確認します）'}</small>
          </div>
          <Switch
            checked={state.cameraPermission === 'allowed'}
            onChange={c => {
              dispatch({ type: 'setCameraPermission', permission: c ? 'allowed' : 'denied' });
              notify(c ? 'カメラを許可しました' : 'カメラを許可しませんでした');
            }}
          />
        </div>
      </div>
    </>
  );
}

function ScreenPage() {
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  const [unsupported] = useState(() => !document.documentElement.requestFullscreen);
  const { notify } = useUi();

  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify('この環境では全画面にできません');
    }
  };

  return (
    <div className="settings-card">
      <div className="settings-row">
        <div className="grow">
          <span>大画面にする</span>
          <small>{unsupported ? 'この端末・ブラウザは全画面に対応していません' : full ? '全画面で表示しています' : 'ボタンを押すと全画面で表示します'}</small>
        </div>
        <Button onClick={toggle} disabled={unsupported}>{full ? '全画面を終了' : '全画面で表示する'}</Button>
      </div>
    </div>
  );
}

function IconSizePage() {
  const { state, dispatch } = useAppState();
  const opts: { id: 'auto' | 'small' | 'normal' | 'large'; note: string }[] = [
    { id: 'auto', note: '画面の幅に合わせて大きさを変えます' },
    { id: 'small', note: 'アイコンを小さくします' },
    { id: 'normal', note: '標準の大きさ' },
    { id: 'large', note: 'アイコンを大きくします（見やすさ優先）' },
  ];
  return (
    <>
      <p className="settings-sub-label">アプリアイコンの大きさ</p>
      <div className="settings-card">
        {opts.map(o => (
          <button
            key={o.id}
            type="button"
            className="settings-row"
            aria-pressed={state.iconSize === o.id}
            onClick={() => dispatch({ type: 'setIconSize', iconSize: o.id })}
            style={{ width: '100%', background: 'none', border: 0, textAlign: 'left', cursor: 'pointer' }}
          >
            <div className="grow">
              <span>{ICON_LABEL[o.id]}</span>
              <small>{o.note}</small>
            </div>
            {state.iconSize === o.id && <Icon name="check" size={20} />}
          </button>
        ))}
      </div>
    </>
  );
}

function NavBarPage() {
  const { state, dispatch } = useAppState();
  const opts: { id: 'thin' | 'normal' | 'thick'; h: number }[] = [
    { id: 'thin', h: 40 },
    { id: 'normal', h: 52 },
    { id: 'thick', h: 80 },
  ];
  return (
    <>
      <p className="settings-sub-label">ホームバーの厚さ</p>
      <div className="settings-card">
        {opts.map(o => (
          <button
            key={o.id}
            type="button"
            className="settings-row"
            aria-pressed={state.navBar === o.id}
            onClick={() => dispatch({ type: 'setNavBar', navBar: o.id })}
            style={{ width: '100%', background: 'none', border: 0, textAlign: 'left', cursor: 'pointer' }}
          >
            <div className="grow">
              <span>{NAV_LABEL[o.id]}</span>
              <small>高さ {o.h}px</small>
            </div>
            {state.navBar === o.id && <Icon name="check" size={20} />}
          </button>
        ))}
      </div>
      <div className="settings-card" aria-hidden="true" style={{ padding: 12 }}>
        <div className="navbar-preview" style={{ height: NAV_PREVIEW[state.navBar] }}>
          <span className="navbar-preview-bar" />
        </div>
      </div>
    </>
  );
}
const NAV_PREVIEW = { thin: 40, normal: 52, thick: 80 } as const;

function HomePage() {
  const { state, dispatch } = useAppState();
  const { confirm } = useUi();

  const removeAllWidgets = async () => {
    if (!state.widgets.length) return;
    const ok = await confirm({ title: 'ウィジェットを削除', message: 'ホームのウィジェットをすべて削除します。', confirmLabel: '削除', danger: true });
    if (!ok) return;
    state.widgets.forEach(id => dispatch({ type: 'removeWidget', id }));
  };

  return (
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
  );
}

function DataPage() {
  const { state, dispatch } = useAppState();
  const { confirm, notify } = useUi();

  const resetAll = async () => {
    const ok = await confirm({ title: 'すべてのデータを消去', message: 'アプリ、ウィジェット、メモ、予定、ファイル、開発したアプリがすべて消えます。元に戻せません。', confirmLabel: '消去', danger: true });
    if (!ok) return;
    state.files.forEach(f => {
      if (f.blobId) deleteBlob(f.blobId).catch(() => {});
    });
    deleteBlob(WALLPAPER_BLOB).catch(() => {});
    deleteBlob(LOCK_WALLPAPER_BLOB).catch(() => {});
    dispatch({ type: 'reset' });
    notify('データを消去しました');
  };

  return (
    <div className="settings-card">
      <div className="settings-row">
        <div className="grow">
          <span>すべてのデータを消去</span>
          <small>この端末に保存された内容をすべて削除します</small>
        </div>
        <Button variant="text" className="danger" onClick={resetAll}>消去</Button>
      </div>
    </div>
  );
}

function AboutPage() {
  const { notify } = useUi();
  const [canInstall, setCanInstall] = useState(() => !!getInstallPrompt());
  const [installed, setInstalled] = useState(() => window.matchMedia?.('(display-mode: standalone)').matches ?? false);

  useEffect(() => {
    const onReady = () => setCanInstall(!!getInstallPrompt());
    const onInstalled = () => {
      setInstalled(true);
      setCanInstall(false);
    };
    window.addEventListener('pwa-installable', onReady);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('pwa-installable', onReady);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    const prompt = getInstallPrompt();
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') notify('アプリとして追加しました');
    setInstalled(false);
    setCanInstall(false);
    clearInstallPrompt();
  };

  return (
    <>
      <div className="settings-card">
        <div className="settings-row">
          <span className="grow">Workspace OS</span>
          <span className="sub">2.1.0</span>
        </div>
      </div>
      <div className="settings-card">
        <div className="settings-row">
          <div className="grow">
            <span>アプリとして追加</span>
            <small>{installed ? 'アプリとして開いています' : canInstall ? 'ホーム画面に追加して、アプリのように開けます' : 'ブラウザのメニューから「ホーム画面に追加」で追加できます'}</small>
          </div>
          <Button variant="tonal" disabled={!canInstall} onClick={install}>追加</Button>
        </div>
      </div>
    </>
  );
}

const PAGE_VIEW: Record<SubPage, () => JSX.Element> = {
  appearance: AppearancePage,
  animation: AnimationPage,
  wallpaper: WallpaperPage,
  security: SecurityPage,
  notify: NotifyPage,
  permissions: PermissionsPage,
  screen: ScreenPage,
  navbar: NavBarPage,
  icons: IconSizePage,
  home: HomePage,
  data: DataPage,
  about: AboutPage,
};

export function SettingsApp() {
  const { state } = useAppState();
  const [page, setPage] = useState<SubPage | null>(null);
  const [dir, setDir] = useState(1);

  const open = (id: SubPage) => {
    setDir(1);
    setPage(id);
  };
  const back = () => {
    setDir(-1);
    setPage(null);
  };

  const current = ITEMS.find(i => i.id === page);
  const View = page ? PAGE_VIEW[page] : null;

  return (
    <div className="settings">
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        {!current || !View ? (
          <motion.div key="list" className="settings-list" custom={dir} variants={pageSlide} initial="enter" animate="center" exit="exit" transition={{ duration: DUR.medium, ease: EASE.decelerate }}>
            <h1 className="settings-heading">設定</h1>
            <ul className="settings-menu">
              {ITEMS.map(item => (
                <li key={item.id}>
                  <button type="button" className="settings-item" onClick={() => open(item.id)}>
                    <span className="settings-item-ic" style={{ background: item.color }}>
                      <Icon name={item.icon} size={22} />
                    </span>
                    <span className="settings-item-text">
                      <b>{item.title}</b>
                      <small>{item.desc(state)}</small>
                    </span>
                    <Icon name="chevron_right" />
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        ) : (
          <motion.div key={current.id} className="settings-page" custom={dir} variants={pageSlide} initial="enter" animate="center" exit="exit" transition={{ duration: DUR.medium, ease: EASE.decelerate }}>
            <PageHead title={current.title} onBack={back} />
            <View />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
