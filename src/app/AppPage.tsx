import { AnimatePresence, motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { APP_VIEWS } from '../apps/registry';
import { AppSwitcherSheet } from '../sheets/Sheets';
import { DUR, EASE } from '../lib/motion';
import { isLow } from '../lib/perf';

export function AppPage() {
  const { state } = useAppState();
  const { appId, appOpen, origin, openSheet, closeApp } = useUi();
  const app = appId ? appById(state, appId) : undefined;
  const View = appId ? APP_VIEWS[appId] : undefined;
  const low = isLow();
  const cx = origin?.x ?? window.innerWidth / 2;
  const cy = origin?.y ?? window.innerHeight / 2;
  const maxR = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
  const clip = (r: number) => `circle(${r}px at ${cx}px ${cy}px)`;

  return (
    <AnimatePresence>
      {appOpen && app && (
        <motion.section
          key="app-page"
          className="app-page"
          role="dialog"
          aria-modal="true"
          aria-label={app.name}
          initial={low ? { opacity: 0, scale: 0.97 } : { clipPath: clip(0) }}
          animate={low ? { opacity: 1, scale: 1 } : { clipPath: clip(maxR) }}
          exit={low ? { opacity: 0, scale: 0.97 } : { clipPath: clip(0), opacity: 0 }}
          transition={{ duration: DUR.long, ease: EASE.standard }}
        >
          <motion.div
            key={app.id}
            className="app-body"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: DUR.medium, ease: EASE.decelerate }}
          >
            {View && <View />}
          </motion.div>
          <nav className="gnav" aria-label="アプリ操作">
            <motion.button type="button" className="gbtn" aria-label="アプリを切り替える" whileTap={{ scale: 0.92 }} onClick={() => openSheet(<AppSwitcherSheet />)}>
              <Icon name="apps" />
            </motion.button>
            <motion.button type="button" className="gbtn" aria-label="ホームへ戻る" whileTap={{ scale: 0.92 }} onClick={closeApp}>
              <span className="gpill" />
            </motion.button>
          </nav>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
