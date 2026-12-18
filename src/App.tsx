import { useLayoutEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { AppStateProvider, useAppState } from './state/AppStateContext';
import { UiProvider } from './state/UiContext';
import { Home } from './home/Home';
import { AppPage } from './app/AppPage';
import { SheetHost } from './components/SheetHost';
import { Toaster } from './components/Toaster';

function ThemeSync() {
  const { state } = useAppState();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    root.dataset.mode = state.mode;
  }, [state.theme, state.mode]);
  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppStateProvider>
        <UiProvider>
          <ThemeSync />
          <Home />
          <AppPage />
          <SheetHost />
          <Toaster />
        </UiProvider>
      </AppStateProvider>
    </MotionConfig>
  );
}
