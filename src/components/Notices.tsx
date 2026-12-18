import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { useLock } from '../state/LockContext';
import { useNow } from '../lib/hooks';
import { calendarKey, pad } from '../lib/format';
import { dismissBanner, markAllRead, clearNotices, pushNotice, removeNotice, useNotices } from '../lib/notices';
import { Button, Icon } from './Controls';
import { EASE, DUR } from '../lib/motion';
import type { AppState } from '../types';

const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** 通知を出してよいか（全体の許可と、アプリごとの許可の両方が必要） */
export function notifyAllowed(s: AppState, appId: string): boolean {
  return s.notifyPermission === 'allowed' && s.notifyApps[appId] !== false;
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
    if (!notifyAllowed(state, 'calendar')) return;
    for (const e of due) {
      if (seen.current.has(e.id)) continue;
      seen.current.add(e.id);
      pushNotice({ title: '予定の時間です', body: `${e.time}　${e.title}`, appId: 'calendar' });
    }
  }, [now, state]);

  return null;
}

/** 画面上部に出る通知バナー（数秒で消える。タップで関連アプリを開く） */
export function NoticeBanner() {
  const { banner } = useNotices();
  const { openApp } = useUi();

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(dismissBanner, 4500);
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
          initial={{ y: -90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -90, opacity: 0 }}
          transition={{ duration: DUR.medium, ease: EASE.decelerate }}
          drag="y"
          dragConstraints={{ top: -120, bottom: 0 }}
          dragElastic={0.1}
          onDragEnd={(_, info) => {
            if (info.offset.y < -30) dismissBanner();
          }}
          onClick={() => {
            if (banner.appId) openApp(banner.appId);
            dismissBanner();
          }}
        >
          <span className="notice-ic">
            <Icon name="notifications" size={20} />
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

/** 通知センター（ホームの通知ボタンから下のシートで開く）。項目は左へスワイプで削除 */
export function NoticeSheet() {
  const { items } = useNotices();
  const { openApp, closeSheet } = useUi();

  useEffect(() => {
    markAllRead();
  }, []);

  const fmt = (t: number) => new Date(t).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="form notice-sheet">
      <h3 className="st">通知</h3>
      {items.length === 0 ? (
        <p className="ss">新しい通知はありません</p>
      ) : (
        <>
          <p className="ss">左にスワイプすると削除できます</p>
          <ul className="notice-list">
            <AnimatePresence initial={false}>
              {items.map(n => (
                <motion.li
                  key={n.id}
                  className="notice-swipe"
                  layout
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: DUR.short }}
                >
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
                    <span className="notice-ic">
                      <Icon name="notifications" size={18} />
                    </span>
                    <span className="notice-text">
                      <b>{n.title}</b>
                      <small>{n.body}</small>
                    </span>
                    <time>{fmt(n.time)}</time>
                  </motion.button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="row end">
            <Button variant="text" onClick={() => clearNotices()}>すべて消去</Button>
          </div>
        </>
      )}
    </div>
  );
}
