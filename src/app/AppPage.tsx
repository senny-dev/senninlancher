import { motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { APP_VIEWS } from '../apps/registry';
import { ProjectView } from '../apps/StudioApp';
import { DUR, EASE } from '../lib/motion';
import { isLow } from '../lib/perf';
import { bodyRefs } from '../lib/snapshot';

// 余白を取り除いて全面表示するアプリ（メディア系）
const FULLBLEED_APPS = new Set(['gallery', 'camera', 'imageviewer', 'videoplayer', 'pdfviewer']);

export function AppPage() {
  const { state } = useAppState();
  const { running, appId, appOpen, launchId, origin, closeApp, goBack, openRecents } = useUi();
  const low = isLow();
  const cx = origin?.x ?? window.innerWidth / 2;
  const cy = origin?.y ?? window.innerHeight / 2;
  const maxR = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
  const clip = (r: number) => `circle(${r}px at ${cx}px ${cy}px)`;

  return (
    <>
      {running.map(id => {
        const app = appById(state, id);
        const View = APP_VIEWS[id];
        if (!app) return null;
        const active = appOpen && appId === id;
        const openState = low
          ? { opacity: 1, scale: 1, visibility: 'visible' }
          : { clipPath: clip(maxR), opacity: 1, visibility: 'visible' };
        // 閉じるときは、カードが少し縮みながら上へ消える（起動中アプリの画像と同じ動き）
        const closedState = low
          ? { opacity: 0, scale: 0.98, transitionEnd: { visibility: 'hidden' } }
          : { opacity: 0, scale: 0.9, y: -48, borderRadius: 28, transitionEnd: { visibility: 'hidden' } };
        return (
          <motion.section
            key={id}
            className="app-page"
            role="dialog"
            aria-modal="true"
            aria-label={app.name}
            aria-hidden={!active}
            style={{ visibility: active ? 'visible' : 'hidden' }}
            initial={active ? (low ? { opacity: 0, scale: 0.98 } : { clipPath: clip(0), opacity: 0 }) : false}
            animate={active ? openState : closedState}
            transition={{ duration: active ? (launchId === id ? DUR.long : 0) : DUR.medium, ease: EASE.standard }}
          >
            <div
              className={`app-body ${id.startsWith('proj-') || FULLBLEED_APPS.has(id) ? 'fullbleed' : ''} ${FULLBLEED_APPS.has(id) ? 'media' : ''}`}
              ref={el => {
                if (el) bodyRefs.set(id, el);
                else bodyRefs.delete(id);
              }}
            >
              {View ? <View /> : <ProjectView id={id} />}
            </div>
            <nav className="gnav" aria-label="操作">
              <motion.button type="button" className="gbtn" aria-label="戻る" whileTap={{ scale: 0.92 }} onClick={goBack}>
                <Icon name="arrow_back" />
              </motion.button>
              <motion.button type="button" className="gbtn" aria-label="ホームへ戻る" whileTap={{ scale: 0.92 }} onClick={closeApp}>
                <span className="gpill" />
              </motion.button>
              <motion.button type="button" className="gbtn" aria-label="起動中のアプリ" whileTap={{ scale: 0.92 }} onClick={openRecents}>
                <Icon name="view_carousel" />
              </motion.button>
            </nav>
          </motion.section>
        );
      })}
    </>
  );
}
