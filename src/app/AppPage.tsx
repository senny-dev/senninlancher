import { AnimatePresence, motion } from 'motion/react';
import { appById, useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { APP_VIEWS } from '../apps/registry';
import { AppSwitcherSheet } from '../sheets/Sheets';

export function AppPage() {
  const { state } = useAppState();
  const { appId, appOpen, origin, openSheet, closeApp } = useUi();
  const app = appId ? appById(state, appId) : undefined;
  const View = appId ? APP_VIEWS[appId] : undefined;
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
          initial={{ clipPath: clip(0) }}
          animate={{ clipPath: clip(maxR) }}
          exit={{ clipPath: clip(0), opacity: 0 }}
          transition={{ clipPath: { duration: 0.58, ease: [0.22, 0.8, 0.2, 1] }, opacity: { duration: 0.2 } }}
        >
          <motion.div
            key={app.id}
            className="app-body"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.3, ease: 'easeOut' }}
          >
            {View && <View />}
          </motion.div>
          <nav className="gnav" aria-label="アプリ操作">
            <motion.button type="button" className="gbtn" aria-label="アプリを切り替える" whileTap={{ scale: 0.85 }} onClick={() => openSheet(<AppSwitcherSheet />)}>
              <Icon name="apps" />
            </motion.button>
            <motion.button type="button" className="gbtn" aria-label="ホームへ戻る" whileTap={{ scale: 0.85 }} onClick={closeApp}>
              <span className="gpill" />
            </motion.button>
          </nav>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
