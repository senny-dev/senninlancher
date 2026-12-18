import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Button } from '../components/Controls';
import { useUi } from '../state/UiContext';
import { copyText, fmtSec } from '../lib/format';

const LOWER = 'abcdefghijkmnpqrstuvwxyz';

export function PasswordApp() {
  const { notify } = useUi();
  const [len, setLen] = useState(16);
  const [upper, setUpper] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [pw, setPw] = useState('');

  const generate = useCallback(() => {
    let set = LOWER;
    if (upper) set += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (digits) set += '23456789';
    if (symbols) set += '!@#$%^&*-_=+?';
    const rnd = new Uint32Array(len);
    crypto.getRandomValues(rnd);
    return Array.from(rnd, v => set[v % set.length]).join('');
  }, [len, upper, digits, symbols]);

  useEffect(() => {
    setPw(generate());
  }, [generate]);

  return (
    <div className="form">
      <div className="pw-row">
        <motion.output key={pw} className="pw-out mono" initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>
          {pw}
        </motion.output>
        <Button variant="tonal" onClick={() => copyText(pw).then(ok => notify(ok ? 'パスワードをコピーしました' : 'コピーに失敗しました'))}>コピー</Button>
      </div>
      <label className="lbl-inline">
        長さ <b className="mono">{len}</b>
        <input type="range" min={8} max={40} value={len} onChange={e => setLen(Number(e.target.value))} />
      </label>
      <div className="row wrap">
        <label className="check"><input type="checkbox" checked={upper} onChange={e => setUpper(e.target.checked)} />大文字</label>
        <label className="check"><input type="checkbox" checked={digits} onChange={e => setDigits(e.target.checked)} />数字</label>
        <label className="check"><input type="checkbox" checked={symbols} onChange={e => setSymbols(e.target.checked)} />記号</label>
      </div>
      <Button onClick={() => setPw(generate())}>再生成</Button>
    </div>
  );
}

const DURATION = { work: 25 * 60, break: 5 * 60 } as const;
type Mode = keyof typeof DURATION;

export function PomodoroApp() {
  const { notify } = useUi();
  const [mode, setMode] = useState<Mode>('work');
  const [left, setLeft] = useState<number>(DURATION.work);
  const [running, setRunning] = useState(false);
  const total = DURATION[mode];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setLeft(v => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && left === 0) {
      setRunning(false);
      notify(mode === 'work' ? '集中タイム終了。休憩しましょう' : '休憩終了です');
      setLeft(DURATION[mode]);
    }
  }, [left, running, mode, notify]);

  const pick = (m: Mode) => {
    setRunning(false);
    setMode(m);
    setLeft(DURATION[m]);
  };

  const reset = () => {
    setRunning(false);
    setLeft(total);
  };

  return (
    <div className="pomo">
      <div className="row">
        <button type="button" className={`chip ${mode === 'work' ? 'sel' : ''}`} onClick={() => pick('work')}>集中 25分</button>
        <button type="button" className={`chip ${mode === 'break' ? 'sel' : ''}`} onClick={() => pick('break')}>休憩 5分</button>
      </div>
      <div className="pomo-wrap">
        <svg className="pomo-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle className="pomo-track" cx="50" cy="50" r="46" />
          <motion.circle className="pomo-fill" cx="50" cy="50" r="46" pathLength={1} initial={false} animate={{ pathLength: left / total }} transition={{ duration: 0.9, ease: 'linear' }} />
        </svg>
        <div className="pomo-time mono">{fmtSec(left)}</div>
      </div>
      <div className="row">
        <Button onClick={() => setRunning(r => !r)}>{running ? '一時停止' : left < total ? '再開' : '開始'}</Button>
        <Button variant="outlined" onClick={reset}>リセット</Button>
      </div>
    </div>
  );
}
