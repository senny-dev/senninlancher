import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Button, Icon } from '../components/Controls';
import { uploadFiles } from './FilesApp';

/** カメラを使ってよいか聞く（下からのシート） */
function CameraAskSheet() {
  const { dispatch } = useAppState();
  const { closeSheet, notify } = useUi();
  return (
    <div className="form">
      <h3 className="st">カメラを許可しますか？</h3>
      <p className="ss">カメラアプリで写真を撮影するために、カメラを使用します。撮った写真は写真フォルダに保存されます。</p>
      <div className="row end">
        <Button
          variant="text"
          onClick={() => {
            dispatch({ type: 'setCameraPermission', permission: 'denied' });
            notify('カメラは使えません');
            closeSheet();
          }}
        >
          許可しない
        </Button>
        <Button
          onClick={() => {
            dispatch({ type: 'setCameraPermission', permission: 'allowed' });
            closeSheet();
          }}
        >
          許可する
        </Button>
      </div>
    </div>
  );
}

const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

export function CameraApp() {
  const { state, dispatch } = useAppState();
  const { appOpen, appId, openApp, openSheet, notify } = useUi();
  const active = appOpen && appId === 'camera';
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);

  // 初めて開いたとき、許可を聞く
  useEffect(() => {
    if (active && state.cameraPermission === 'unset') openSheet(<CameraAskSheet />);
  }, [active, state.cameraPermission, openSheet]);

  // 画面に出ている間だけカメラを動かす（閉じたら必ず止める）
  useEffect(() => {
    if (!active || state.cameraPermission !== 'allowed') {
      setReady(false);
      return;
    }
    let alive = true;
    let stream: MediaStream | null = null;
    setError('');
    setReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('この端末ではカメラを使えません');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing }, audio: false })
      .then(s => {
        if (!alive) {
          s.getTracks().forEach(t => t.stop());
          return;
        }
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
        setReady(true);
      })
      .catch(() => {
        if (alive) setError('カメラを起動できませんでした。ブラウザのカメラの許可を確認してください。');
      });
    return () => {
      alive = false;
      stream?.getTracks().forEach(t => t.stop());
      if (video.current) video.current.srcObject = null;
    };
  }, [active, state.cameraPermission, facing, retry]);

  const shoot = async () => {
    const v = video.current;
    if (!v || !ready || busy || !v.videoWidth) return;
    setBusy(true);
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setBusy(false);
      return;
    }
    // 前面カメラは鏡写しで保存する（画面の見た目と同じにする）
    if (facing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0);
    setFlashKey(k => k + 1);
    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.92));
    if (blob) {
      const file = new File([blob], `IMG_${stamp()}.jpg`, { type: 'image/jpeg' });
      await uploadFiles([file], '/写真', dispatch, notify);
    } else {
      notify('撮影できませんでした');
    }
    setBusy(false);
  };

  const denied = state.cameraPermission === 'denied';
  const unset = state.cameraPermission === 'unset';

  return (
    <div className="cam">
      <video ref={video} className={`cam-video ${facing === 'user' ? 'mirror' : ''}`} playsInline muted autoPlay />

      {flashKey > 0 && (
        <motion.div key={flashKey} className="cam-flash" initial={{ opacity: 0.8 }} animate={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-hidden="true" />
      )}

      {(denied || unset || error) && (
        <div className="cam-msg">
          <Icon name="no_photography" size={44} />
          <p>{denied ? 'カメラの使用が許可されていません' : unset ? 'カメラの許可を選ぶと使えます' : error}</p>
          {(denied || error) && (
            <Button
              variant="tonal"
              icon="refresh"
              onClick={() => {
                if (denied) dispatch({ type: 'setCameraPermission', permission: 'unset' });
                else setRetry(r => r + 1);
                setError('');
              }}
            >
              {denied ? '許可を選び直す' : '再試行'}
            </Button>
          )}
        </div>
      )}

      <div className="cam-bar">
        <button type="button" className="cam-side" aria-label="ギャラリーを開く" onClick={() => openApp('gallery')}>
          <Icon name="photo_library" size={22} />
        </button>
        <button type="button" className="cam-shutter" aria-label="撮影" disabled={!ready || busy} onClick={shoot}>
          <span />
        </button>
        <button type="button" className="cam-side" aria-label="前面と背面を切り替え" onClick={() => setFacing(f => (f === 'environment' ? 'user' : 'environment'))}>
          <Icon name="cameraswitch" size={22} />
        </button>
      </div>
    </div>
  );
}
