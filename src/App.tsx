import { useLayoutEffect } from 'react';
import { resolvePerf } from './lib/perf';
import { MotionConfig } from 'motion/react';
import { AppStateProvider, useAppState } from './state/AppStateContext';
import { UiProvider } from './state/UiContext';
import { Home } from './home/Home';
import { AppPage } from './app/AppPage';
import { RecentsView } from './app/RecentsView';
import { SheetHost } from './components/SheetHost';
import { Toaster } from './components/Toaster';
import { DialogHost } from './components/DialogHost';
import { LockScreen } from './components/LockScreen';
import { Setup } from './components/Setup';
import { LockProvider } from './state/LockContext';

function ThemeSync() {
  const { state } = useAppState();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    root.dataset.mode = state.mode;
    root.dataset.perf = resolvePerf(state.perfMode);
  }, [state.theme, state.mode, state.perfMode]);
  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppStateProvider>
        <LockProvider>
        <UiProvider>
          <ThemeSync />
          <Home />
          <AppPage />
          <RecentsView />
          <SheetHost />
          <Toaster />
          <DialogHost />
          <Setup />
          <LockScreen />
        </UiProvider>
        </LockProvider>
      </AppStateProvider>
    </MotionConfig>
  );
}
