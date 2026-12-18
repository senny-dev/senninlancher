import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useLock } from '../state/LockContext';
import { useNow } from '../lib/hooks';
import { timeLabel } from '../lib/format';
import { checkPin } from '../lib/pin';
import { PinEntry } from './PinEntry';
import { Icon } from './Controls';

const MAX_FAILS = 5;
const COOLDOWN_SEC = 30;

export function LockScreen() {
  const { state } = useAppState();
  const { locked, unlock } = useLock();
  const now = useNow(1000);
  const [fails, setFails] = useState(0);
  const [shake, setShake] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [until, setUntil] = useState(0);
  const [error, setError] = useState('');
  const pin = state.pin;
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
          <div className="lock-clock">
            <span className="lock-time">{timeLabel(now)}</span>
            <span className="lock-date">{now.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}</span>
          </div>
          <div className="lock-body">
            <span className="lock-icon">
              <Icon name="lock" size={28} />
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
