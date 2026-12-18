import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Icon } from './Controls';

export const MIN_PIN = 4;
export const MAX_PIN = 6;

export function PinDots({ filled, total = MAX_PIN, shake = 0 }: { filled: number; total?: number; shake?: number }) {
  return (
    <motion.div
      key={shake}
      className="pin-dots"
      aria-label={`${filled}桁入力`}
      initial={{ x: 0 }}
      animate={shake ? { x: [0, -12, 12, -8, 8, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`pin-dot ${i < filled ? 'on' : ''}`} />
      ))}
    </motion.div>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'ok', '0', 'back'];

interface PinEntryProps {
  title: string;
  text?: string;
  autoLen?: number;
  error?: string;
  shake?: number;
  resetKey?: number;
  disabled?: boolean;
  onComplete: (pin: string) => void;
}

export function PinEntry({ title, text, autoLen, error, shake = 0, resetKey = 0, disabled, onComplete }: PinEntryProps) {
  const [value, setValue] = useState('');
  useEffect(() => {
    setValue('');
  }, [resetKey]);

  const press = (k: string) => {
    if (disabled) return;
    if (k === 'back') {
      setValue(v => v.slice(0, -1));
      return;
    }
    if (k === 'ok') {
      if (value.length >= MIN_PIN) onComplete(value);
      return;
    }
    const next = (value + k).slice(0, MAX_PIN);
    setValue(next);
    if (autoLen && next.length === autoLen) onComplete(next);
  };

  return (
    <div className="pin-entry">
      <h2 className="pin-title">{title}</h2>
      {text && <p className="sub pin-text">{text}</p>}
      <PinDots filled={value.length} total={autoLen ?? MAX_PIN} shake={shake} />
      <p className="err pin-error" role="alert">{error ?? ''}</p>
      <div className="pin-pad">
        {KEYS.map(k => {
          if (k === 'ok')
            return (
              <motion.button key={k} type="button" className="pin-key fn" aria-label="確定" disabled={!!disabled || value.length < MIN_PIN} whileTap={{ scale: 0.9 }} onClick={() => press(k)}>
                <Icon name="check" />
              </motion.button>
            );
          if (k === 'back')
            return (
              <motion.button key={k} type="button" className="pin-key fn" aria-label="一文字消す" disabled={!!disabled} whileTap={{ scale: 0.9 }} onClick={() => press(k)}>
                <Icon name="backspace" />
              </motion.button>
            );
          return (
            <motion.button key={k} type="button" className="pin-key" disabled={!!disabled} whileTap={{ scale: 0.9 }} onClick={() => press(k)}>
              {k}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
