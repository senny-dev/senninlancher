import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon, IconButton } from '../components/Controls';
import { DUR, EASE } from '../lib/motion';
import { isLow } from '../lib/perf';
import { bodyRefs, snapshotHtml } from '../lib/snapshot';

/** 起動中アプリ一覧: 中央のカードを大きく、左右のカードは奥に重ねて表示する（Android の最近使用したアプリ風） */
export function RecentsView() {
  const { state } = useAppState();
  const { recentsOpen, running, closeRecents, openApp, killApp, killAll } = useUi();
  const low = isLow();
  const [snaps, setSnaps] = useState<Record<string, string>>({});
  const [cur, setCur] = useState(0);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!recentsOpen) return;
    const next: Record<string, string> = {};
    if (!low) {
      running.forEach(id => {
        const el = bodyRefs.get(id);
        if (el) next[id] = snapshotHtml(el);
      });
    }
    setSnaps(next);
    // 開いたときは、いちばん新しく開いたアプリを中央にする
    setCur(Math.max(0, running.length - 1));
    setMenu(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentsOpen]);

  useEffect(() => {
    setCur(c => Math.min(c, Math.max(0, running.length - 1)));
  }, [running.length]);

  const cardW = Math.round(Math.min(window.innerWidth * 0.68, 320));
  const gap = 18;
  const index = Math.min(cur, Math.max(0, running.length - 1));

  return (
    <AnimatePresence>
      {recentsOpen && (
        <motion.div
          key="recents"
          className="recents rv"
          role="dialog"
          aria-modal="true"
          aria-label="起動中のアプリ"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: DUR.medium } }}
          exit={{ opacity: 0, transition: { duration: DUR.short } }}
          onClick={() => setMenu(false)}
        >
          <header className="rv-top">
            <span className="rv-pill">起動中のアプリ{running.length}件</span>
            <div className="rv-menu-wrap">
              <IconButton icon="more_vert" label="メニュー" onClick={() => setMenu(m => !m)} />
              <AnimatePresence>
                {menu && running.length > 0 && (
                  <motion.button
                    type="button"
                    className="rv-menu-item"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: DUR.short, ease: EASE.standard }}
                    onClick={e => {
                      e.stopPropagation();
                      killAll();
                    }}
                  >
                    すべて閉じる
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </header>

          <div className="rv-stage">
            {running.length === 0 && <p className="empty">起動中のアプリはありません</p>}
            <AnimatePresence initial={false}>
              {running.map((id, i) => {
                const app = appById(state, id);
                if (!app) return null;
                const d = i - index;
                const dist = Math.abs(d);
                return (
                  <motion.div
                    key={id}
                    className="rv-slot"
                    style={{ zIndex: 100 - dist }}
                    initial={{ opacity: 0, y: 40, scale: 0.9 }}
                    animate={{
                      x: d * (cardW + gap),
                      y: 0,
                      scale: dist === 0 ? 1 : 0.88,
                      rotate: d * -1.5,
                      opacity: dist > 2 ? 0 : 1 - dist * 0.25,
                    }}
                    exit={{ opacity: 0, y: -320, scale: 0.9, transition: { duration: DUR.short, ease: EASE.standard } }}
                    transition={{ duration: DUR.medium, ease: EASE.standard }}
                    onClick={e => {
                      e.stopPropagation();
                      if (dist > 0) setCur(i);
                    }}
                  >
                    <motion.div
                      className="rv-card"
                      drag
                      dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
                      dragElastic={{ top: 0.9, bottom: 0.9, left: 0.25, right: 0.25 }}
                      onDragEnd={(_, info) => {
                        if (info.offset.y < -110 || info.velocity.y < -600) {
                          killApp(id);
                          return;
                        }
                        if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 600) {
                          const dir = info.offset.x < 0 || info.velocity.x < 0 ? 1 : -1;
                          setCur(c => Math.min(running.length - 1, Math.max(0, c + dir)));
                        }
                      }}
                    >
                      <div className="recent-head">
                        <span className="rv-ic" style={{ background: app.color }}>
                          <Icon name={app.icon} size={16} />
                        </span>
                        <span className="recent-name">{app.name}</span>
                        <IconButton icon="close" label={`${app.name}を終了`} onClick={() => killApp(id)} />
                      </div>
                      <button
                        type="button"
                        className="recent-body"
                        aria-label={`${app.name}を開く`}
                        onClick={() => {
                          if (dist !== 0) return;
                          closeRecents();
                          openApp(id);
                        }}
                      >
                        {snaps[id] ? (
                          <span className="recent-screen" dangerouslySetInnerHTML={{ __html: snaps[id] }} />
                        ) : (
                          <span className="recent-fallback" style={{ background: app.color }}>
                            <Icon name={app.icon} size={48} />
                          </span>
                        )}
                      </button>
                    </motion.div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {running.length > 0 && (
            <div className="rv-bottom">
              <button type="button" className="rv-close-all" onClick={killAll}>全て閉じる</button>
            </div>
          )}

          <nav className="gnav" aria-label="操作" onClick={e => e.stopPropagation()}>
            <span className="gbtn-spacer" />
            <button type="button" className="gbtn" aria-label="閉じる" onClick={closeRecents}>
              <span className="gpill" />
            </button>
            <span className="gbtn-spacer" />
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
