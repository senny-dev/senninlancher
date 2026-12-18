import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { AppIcon, Button, Icon, IconButton } from '../components/Controls';
import { DUR, enter } from '../lib/motion';
import { isLow } from '../lib/perf';
import { bodyRefs, snapshotHtml } from '../lib/snapshot';

export function RecentsView() {
  const { state } = useAppState();
  const { recentsOpen, running, closeRecents, openApp, killApp, killAll, goBack } = useUi();
  const low = isLow();
  const [snaps, setSnaps] = useState<Record<string, string>>({});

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
  }, [recentsOpen, running, low]);

  return (
    <AnimatePresence>
      {recentsOpen && (
        <motion.div
          key="recents"
          className="recents"
          role="dialog"
          aria-modal="true"
          aria-label="起動中のアプリ"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: DUR.medium } }}
          exit={{ opacity: 0, transition: { duration: DUR.short } }}
        >
          <header className="recents-top">
            <span className="app-title">起動中のアプリ</span>
            {running.length > 0 && (
              <Button variant="text" icon="delete_sweep" className="danger" onClick={killAll}>
                すべて削除
              </Button>
            )}
          </header>
          <div className="recents-row">
            {running.length === 0 && <p className="empty">起動中のアプリはありません</p>}
            <AnimatePresence initial={false}>
              {running.map((id, i) => {
                const app = appById(state, id);
                if (!app) return null;
                return (
                  <motion.div
                    key={id}
                    layout
                    className="recent-card"
                    drag="y"
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={{ top: 0.9, bottom: 0.08 }}
                    onDragEnd={(_, info) => {
                      if (info.offset.y < -100 || info.velocity.y < -500) killApp(id);
                    }}
                    initial={{ opacity: 0, scale: 0.85, y: 24 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, y: -280, scale: 0.9, transition: { duration: DUR.short } }}
                    transition={{ ...enter, delay: i * 0.03 }}
                  >
                    <div className="recent-head">
                      <AppIcon icon={app.icon} color={app.color} size={28} />
                      <span className="recent-name">{app.name}</span>
                      <IconButton icon="close" label={`${app.name}を終了`} onClick={() => killApp(id)} />
                    </div>
                    <button
                      type="button"
                      className="recent-body"
                      aria-label={`${app.name}を開く`}
                      onClick={() => {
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
                );
              })}
            </AnimatePresence>
          </div>
          {running.length > 0 && <p className="sub recent-hint">カードを上にスワイプすると終了します</p>}
          <nav className="gnav" aria-label="操作">
            <motion.button type="button" className="gbtn" aria-label="戻る" whileTap={{ scale: 0.92 }} onClick={goBack}>
              <Icon name="arrow_back" />
            </motion.button>
            <motion.button type="button" className="gbtn" aria-label="閉じる" whileTap={{ scale: 0.92 }} onClick={closeRecents}>
              <span className="gpill" />
            </motion.button>
            <span className="gbtn-spacer" />
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
