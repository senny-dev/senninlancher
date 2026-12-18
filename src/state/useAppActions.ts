import { useCallback } from 'react';
import { appById, useAppState } from './AppStateContext';
import { useUi } from './UiContext';

export function useAppActions() {
  const { state, dispatch } = useAppState();
  const { notify, openApp } = useUi();

  const install = useCallback(
    (id: string) => {
      const app = appById(state, id);
      if (!app || state.installed.includes(id)) return;
      dispatch({ type: 'install', id });
      notify(`「${app.name}」をインストールしました`, { label: '開く', run: () => openApp(id) });
    },
    [state, dispatch, notify, openApp],
  );

  const uninstall = useCallback(
    (id: string) => {
      const app = appById(state, id);
      if (!app || app.system) return;
      dispatch({ type: 'uninstall', id });
      notify(`「${app.name}」を削除しました`, { label: '元に戻す', run: () => dispatch({ type: 'restore', app }) });
    },
    [state, dispatch, notify],
  );

  return { install, uninstall };
}
