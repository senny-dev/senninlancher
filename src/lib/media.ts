import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { fileBlob } from './files';
import type { AppFile } from '../types';

/**
 * 動画の再生状態（OS全体で1つだけ）。
 * 映像要素は「表示中の動画ビューア」か「小窓（PiP）」のどちらか一方だけが再生する。
 * 要素を DOM 間で移動すると再生が止まるため、要素ごとに持ち、再生権だけを切り替える。
 */
export interface MediaSession {
  fileId: string | null;
  name: string;
  url: string | null;
  time: number;
  dur: number;
  playing: boolean;
  muted: boolean;
  /** 動画アプリを離れたあとも小窓で表示するか */
  pip: boolean;
  /** 小窓の幅（高さは16:9）。指でピンチ・角のつまみで変える */
  pipW: number;
}

let snap: MediaSession = { fileId: null, name: '', url: null, time: 0, dur: 0, playing: false, muted: false, pip: false, pipW: 184 };
const subs = new Set<() => void>();

const getSnap = () => snap;
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export const getMedia = () => snap;

export function setMedia(p: Partial<MediaSession>) {
  snap = { ...snap, ...p };
  subs.forEach(f => f());
}

export function useMedia(): MediaSession {
  return useSyncExternalStore(subscribe, getSnap, getSnap);
}

let loadSeq = 0;

/** 動画を読み込む（同じファイルなら何もしない）。Blob URL はセッションが管理する */
export async function loadMedia(file: AppFile) {
  if (snap.fileId === file.id && snap.url) return;
  const seq = ++loadSeq;
  const blob = await fileBlob(file);
  if (!blob || seq !== loadSeq) return;
  if (snap.url) URL.revokeObjectURL(snap.url);
  setMedia({ fileId: file.id, name: file.name, url: URL.createObjectURL(blob), time: 0, dur: 0, playing: false });
}

/** 再生を止めて小窓も閉じる */
export function stopMedia() {
  loadSeq++;
  if (snap.url) URL.revokeObjectURL(snap.url);
  setMedia({ fileId: null, name: '', url: null, time: 0, dur: 0, playing: false, pip: false });
}

/**
 * 映像要素を再生権（owner）に応じて同期する。
 * owner になったとき、保存された位置と再生状態から再開し、外れたときは一時停止する。
 * owner でない要素のイベントは無視する（小窓と本体が互いの状態を書き換えないため）。
 */
export function useSyncedVideo(ref: RefObject<HTMLVideoElement>, active: boolean, url: string | null) {
  const owner = useRef(false);
  useEffect(() => {
    const v = ref.current;
    if (!v || !active) return;
    owner.current = true;
    const { time, playing } = getMedia();
    if (time > 0 && Math.abs(v.currentTime - time) > 0.3) v.currentTime = time;
    if (playing) v.play().catch(() => setMedia({ playing: false }));
    return () => {
      owner.current = false;
      v.pause();
    };
  }, [active, url, ref]);
  return owner;
}
