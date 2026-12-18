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
import { OsBridgeHost } from './components/OsBridge';
import { NoticePull } from './components/Notices';

const NAV_HEIGHT = { thin: 40, normal: 52, thick: 80 } as const;
/** 画面幅に合わせたアイコン倍率（390px を基準に 0.9〜1.3） */
const ICON_SCALE = { small: 0.85, normal: 1, large: 1.2 } as const;
function autoIconScale() {
  return Math.min(1.3, Math.max(0.9, window.innerWidth / 390));
}

function ThemeSync() {
  const { state } = useAppState();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    root.dataset.mode = state.mode;
    root.dataset.perf = resolvePerf(state.perfMode);
    root.style.setProperty('--nav-h', `${NAV_HEIGHT[state.navBar]}px`);
    const apply = () => {
      const scale = state.iconSize === 'auto' ? autoIconScale() : ICON_SCALE[state.iconSize];
      root.style.setProperty('--icon-scale', String(scale));
    };
    apply();
    if (state.iconSize !== 'auto') return;
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, [state.theme, state.mode, state.perfMode, state.navBar, state.iconSize]);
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
          <OsBridgeHost />
          <NoticePull />
          <MiniPlayer />
          <LockScreen />
        </UiProvider>
        </LockProvider>
      </AppStateProvider>
    </MotionConfig>
  );
}
