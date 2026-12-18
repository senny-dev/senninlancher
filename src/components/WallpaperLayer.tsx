import { useEffect, useState } from 'react';
import { useAppState } from '../state/AppStateContext';
import { getBlob } from '../lib/db';
import { PRESETS } from '../lib/wallpapers';

/** 画像の保存先。ホーム用は 'wallpaper'、別々のロック画面用は 'wallpaper-lock' */
export const WALLPAPER_BLOB = 'wallpaper';
export const LOCK_WALLPAPER_BLOB = 'wallpaper-lock';

interface Props {
  target?: 'home' | 'lock';
  className?: string;
}

export function WallpaperLayer({ target = 'home', className }: Props) {
  const { state } = useAppState();
  const split = target === 'lock' && !state.wallpaperLinked;
  const wp = split ? state.lockWallpaper : state.wallpaper;
  const blobId = split ? LOCK_WALLPAPER_BLOB : WALLPAPER_BLOB;
  const imageKey = wp?.type === 'image' ? wp.v : 0;
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageKey) {
      setUrl(null);
      return;
    }
    let alive = true;
    let u: string | null = null;
    getBlob(blobId)
      .then(b => {
        if (b && alive) {
          u = URL.createObjectURL(b);
          setUrl(u);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [imageKey, blobId]);

  const preset = wp?.type === 'preset' ? PRESETS.find(p => p.id === wp.id) : undefined;
  const hasImage = !!url && wp?.type === 'image';
  const background = hasImage ? `center / cover no-repeat url("${url}")` : preset ? preset.css : 'var(--surface)';
  return <div className={`wallpaper ${hasImage ? 'has-image' : ''} ${className ?? ''}`} aria-hidden="true" style={{ background }} />;
}
