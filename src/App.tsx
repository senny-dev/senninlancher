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
import { WallpaperLayer } from './components/WallpaperLayer';
import { MiniPlayer, MediaSync } from './components/MiniPlayer';
import { NoticeBanner, NoticeHost } from './components/Notices';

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
          <WallpaperLayer />
          <ThemeSync />
          <Home />
          <AppPage />
          <RecentsView />
          <SheetHost />
          <Toaster />
          <DialogHost />
          <Setup />
          <MediaSync />
          <NoticeHost />
          <NoticeBanner />
          <MiniPlayer />
          <LockScreen />
        </UiProvider>
        </LockProvider>
      </AppStateProvider>
    </MotionConfig>
  );
}
