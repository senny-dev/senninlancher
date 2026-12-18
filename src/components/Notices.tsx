import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState, appById } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { useLock } from '../state/LockContext';
import { useNow } from '../lib/hooks';
import { calendarKey, pad } from '../lib/format';
import { dismissBanner, markAllRead, clearNotices, pushNotice, removeNotice, useNotices, type Notice } from '../lib/notices';
import { Button, Icon } from './Controls';
import { EASE, DUR } from '../lib/motion';
import type { AppState } from '../types';

const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** OSそのものからの通知。アプリごとの許可は聞かない */
export const SYSTEM_APPS = ['settings', 'system'];

interface Payload {
  title: string;
  body: string;
}

/** アプリごとに「通知を許可しますか」を下からのシートで聞く */
function AppNotifyAskSheet({ appId, payload }: { appId: string; payload: Payload }) {
  const { state, dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  const name = appById(state, appId)?.name ?? 'このアプリ';
  return (
    <div className="form">
      <h3 className="st">{name}の通知を許可しますか？</h3>
      <p className="ss">「{name}」が通知を送ろうとしています。許可すると、画面上部にお知らせします。</p>
      <div className="row end">
        <Button
          variant="text"
          onClick={() => {
            dispatch({ type: 'setNotifyApp', id: appId, on: false });
            notify(`${name}の通知はオフです`);
            closeSheet();
          }}
        >
          許可しない
        </Button>
        <Button
          onClick={() => {
            dispatch({ type: 'setNotifyApp', id: appId, on: true });
            pushNotice({ ...payload, appId });
            closeSheet();
          }}
        >
          許可する
        </Button>
      </div>
    </div>
  );
}

/** 通知を出す。全体の許可と、アプリごとの許可を確認し、未回答なら聞く */
export function useNotifyRequest() {
  const { state } = useAppState();
  const { openSheet } = useUi();
  return useCallback(
    (appId: string, payload: Payload) => {
      if (state.notifyPermission !== 'allowed') return;
      if (SYSTEM_APPS.includes(appId) || state.notifyApps[appId] === true) {
        pushNotice({ ...payload, appId });
        return;
      }
      if (state.notifyApps[appId] === false) return;
      openSheet(<AppNotifyAskSheet appId={appId} payload={payload} />);
    },
    [state, openSheet],
  );
}

/** 起動時に「通知を許可しますか」を下からのシートで聞く（未回答の間は、ロック解除後に毎回聞く） */
function NotifyAskSheet() {
  const { dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  return (
    <div className="form">
      <h3 className="st">通知を許可しますか？</h3>
      <p className="ss">予定の時間などを、画面上部のお知らせでお伝えします。あとから設定の「通知」で変更できます。</p>
      <div className="row end">
        <Button
          variant="text"
          onClick={() => {
            dispatch({ type: 'setNotifyPermission', permission: 'denied' });
            notify('通知はオフのままです');
            closeSheet();
          }}
        >
          許可しない
        </Button>
        <Button
          onClick={() => {
            dispatch({ type: 'setNotifyPermission', permission: 'allowed' });
            notify('通知を許可しました');
            closeSheet();
          }}
        >
          許可する
        </Button>
      </div>
    </div>
  );
}

/** 予定の通知と、起動時の許可の確認 */
export function NoticeHost() {
  const { state } = useAppState();
  const { openSheet, sheetOpen } = useUi();
  const { locked } = useLock();
  const now = useNow(15000);
  const request = useNotifyRequest();
  const seen = useRef<Set<string> | null>(null);
  const asked = useRef(false);

  useEffect(() => {
    if (!state.setupDone || state.notifyPermission !== 'unset' || locked || asked.current || sheetOpen) return;
    asked.current = true;
    openSheet(<NotifyAskSheet />);
  }, [state.setupDone, state.notifyPermission, locked, sheetOpen, openSheet]);

  useEffect(() => {
    const today = calendarKey(now);
    const clock = hhmm(now);
    const due = state.events.filter(e => e.time && e.date === today && e.time <= clock);
    // 初回は、すでに時刻を過ぎている予定を通知しない
    if (seen.current === null) {
      seen.current = new Set(due.map(e => e.id));
      return;
    }
    for (const e of due) {
      if (seen.current.has(e.id)) continue;
      seen.current.add(e.id);
      request('calendar', { title: '予定の時間です', body: `${e.time}　${e.title}` });
    }
  }, [now, state, request]);

  return null;
}

/** アプリのアイコン（小さな色の丸）と名前 */
function AppBadge({ appId, state }: { appId?: string; state: AppState }) {
  const def = appId ? appById(state, appId) : undefined;
  const sys = !def;
  return (
    <span className="notice-app">
      <span className="notice-app-ic" style={{ background: def?.color ?? '#5f6368' }}>
        <Icon name={def?.icon ?? 'notifications'} size={12} />
      </span>
      <span className="notice-app-name">{sys ? 'システム' : def.name}</span>
    </span>
  );
}

const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return 'たった今';
  if (m < 60) return `${m}分前`;
  return new Date(t).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
};

/** 画面上部のお知らせ（Android の「ヘッドアップ通知」風。数秒で消え、上にスワイプでも消せる） */
export function NoticeBanner() {
  const { banner } = useNotices();
  const { state } = useAppState();
  const { openApp } = useUi();

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(dismissBanner, 5000);
    return () => window.clearTimeout(t);
  }, [banner?.id]);

  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={banner.id}
          className="notice-banner"
          role="status"
          aria-live="polite"
          initial={{ y: -110, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -110, opacity: 0 }}
          transition={{ duration: DUR.medium, ease: EASE.decelerate }}
          drag="y"
          dragConstraints={{ top: -140, bottom: 0 }}
          dragElastic={0.1}
          onDragEnd={(_, info) => {
            if (info.offset.y < -30) dismissBanner();
          }}
          onClick={() => {
            if (banner.appId) openApp(banner.appId);
            dismissBanner();
          }}
        >
          <span className="notice-head">
            <AppBadge appId={banner.appId} state={state} />
            <span className="notice-time">{ago(banner.time)}</span>
          </span>
          <span className="notice-text">
            <b>{banner.title}</b>
            <small>{banner.body}</small>
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** 画面の上端を下へスワイプすると、通知一覧を開く（スマホの通知シェードと同じ操作） */
export function NoticePull() {
  const { openSheet } = useUi();
  const [start, setStart] = useState<{ id: number; y: number } | null>(null);
  return (
    <div
      className="notice-pull"
      aria-hidden="true"
      onPointerDown={e => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setStart({ id: e.pointerId, y: e.clientY });
      }}
      onPointerUp={e => {
        if (start && start.id === e.pointerId && e.clientY - start.y > 40) openSheet(<NoticeSheet />);
        setStart(null);
      }}
      onPointerCancel={() => setStart(null)}
    />
  );
}

/** 通知センター（ホームの通知ボタンから下のシート）。アプリごとにまとめ、左へスワイプで削除 */
export function NoticeSheet() {
  const { items } = useNotices();
  const { state } = useAppState();
  const { openApp, closeSheet } = useUi();

  useEffect(() => {
    markAllRead();
  }, []);

  const groups = new Map<string, Notice[]>();
  for (const n of items) groups.set(n.appId ?? 'system', [...(groups.get(n.appId ?? 'system') ?? []), n]);

  return (
    <div className="form notice-sheet">
      <h3 className="st">通知</h3>
      {items.length === 0 ? (
        <p className="ss">新しい通知はありません</p>
      ) : (
        <>
          <p className="ss">左にスワイプすると削除できます</p>
          <div className="notice-groups">
            <AnimatePresence initial={false}>
              {[...groups.entries()].map(([app, list]) => (
                <motion.section key={app} className="notice-group" layout exit={{ opacity: 0 }}>
                  <AppBadge appId={app === 'system' ? undefined : app} state={state} />
                  <ul className="notice-list">
                    <AnimatePresence initial={false}>
                      {list.map(n => (
                        <motion.li key={n.id} className="notice-swipe" layout exit={{ opacity: 0, height: 0 }} transition={{ duration: DUR.short }}>
                          <span className="notice-del" aria-hidden="true">
                            <Icon name="delete" size={20} />
                            削除
                          </span>
                          <motion.button
                            type="button"
                            className="notice-item"
                            drag="x"
                            dragConstraints={{ left: -160, right: 0 }}
                            dragElastic={0.08}
                            dragSnapToOrigin
                            onDragEnd={(_, info) => {
                              if (info.offset.x < -90) removeNotice(n.id);
                            }}
                            onClick={() => {
                              if (n.appId) {
                                closeSheet();
                                openApp(n.appId);
                              }
                            }}
                          >
                            <span className="notice-text">
                              <b>{n.title}</b>
                              <small>{n.body}</small>
                            </span>
                            <time>{ago(n.time)}</time>
                          </motion.button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </motion.section>
              ))}
            </AnimatePresence>
          </div>
          <div className="row end">
            <Button variant="text" onClick={() => clearNotices()}>すべて消去</Button>
          </div>
        </>
      )}
    </div>
  );
}
