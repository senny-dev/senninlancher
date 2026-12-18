import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useAnimatedNumber(target: number) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const controls = animate(from.current, target, {
      duration: 0.8,
      ease: 'easeOut',
      onUpdate: v => setValue(Math.round(v)),
    });
    from.current = target;
    return () => controls.stop();
  }, [target]);
  return value;
}
