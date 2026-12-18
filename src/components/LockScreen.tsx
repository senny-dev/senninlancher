import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useLock } from '../state/LockContext';
import { useNow } from '../lib/hooks';
import { timeLabel } from '../lib/format';
import { checkPin } from '../lib/pin';
import { PinEntry } from './PinEntry';
import { Icon } from './Controls';
import { WallpaperLayer } from './WallpaperLayer';

const MAX_FAILS = 5;
const COOLDOWN_SEC = 30;
const SWIPE_PX = 80;

export function LockScreen() {
  const { state } = useAppState();
  const { locked, unlock } = useLock();
  const now = useNow(1000);
  const [fails, setFails] = useState(0);
  const [shake, setShake] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [until, setUntil] = useState(0);
  const [error, setError] = useState('');
  // まず上にスワイプしてから PIN パッドを表示する
  const [revealed, setRevealed] = useState(false);
  const pin = state.pin;
  useEffect(() => {
    if (locked) setRevealed(false);
  }, [locked]);
  const cooling = Math.max(0, Math.ceil((until - now.getTime()) / 1000));

  const verify = async (v: string) => {
    if (!pin || cooling > 0) return;
    if (await checkPin(v, pin)) {
      setFails(0);
      setError('');
      unlock();
      return;
    }
    const next = fails + 1;
    setShake(s => s + 1);
    setResetKey(k => k + 1);
    if (next >= MAX_FAILS) {
      setFails(0);
      setError('');
      setUntil(Date.now() + COOLDOWN_SEC * 1000);
    } else {
      setFails(next);
      setError(`PINが違います。あと${MAX_FAILS - next}回で一時的にロックされます`);
    }
  };

  return (
    <AnimatePresence>
      {locked && pin && (
        <motion.div
          key="lock"
          className="lock"
          role="dialog"
          aria-modal="true"
          aria-label="画面ロック"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.3 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <WallpaperLayer target="lock" className="lock-wallpaper" />
          <div className="lock-clock">
            <span className="lock-time">{timeLabel(now)}</span>
            <span className="lock-date">{now.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}</span>
          </div>
          <div className={`lock-body ${revealed ? 'is-revealed' : ''}`}>
            {!revealed ? (
              <motion.button
                type="button"
                className="lock-swipe"
                aria-label="上にスワイプしてPINを入力"
                drag="y"
                dragConstraints={{ top: -240, bottom: 0 }}
                dragElastic={0.15}
                dragSnapToOrigin
                onDragEnd={(_, info) => {
                  if (info.offset.y < -SWIPE_PX || info.velocity.y < -600) setRevealed(true);
                }}
                onClick={() => setRevealed(true)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <span className="lock-icon">
                  <Icon name="lock" size={28} />
                </span>
                <span className="lock-swipe-label">上にスワイプしてロックを解除</span>
                <span className="lock-chevron" aria-hidden="true">
                  <Icon name="keyboard_arrow_up" size={28} />
                </span>
              </motion.button>
            ) : (
              <motion.div className="lock-pin" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <span className="lock-icon">
                  <Icon name="lock_open" size={28} />
                </span>
                <PinEntry
                  title="PINを入力"
                  text="ロックを解除するにはPINを入力してください"
                  autoLen={pin.len}
                  shake={shake}
                  resetKey={resetKey}
                  disabled={cooling > 0}
                  error={cooling > 0 ? `${cooling}秒後にもう一度入力できます` : error}
                  onComplete={verify}
                />
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
