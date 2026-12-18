import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useNow } from '../lib/hooks';
import { fmtSec, pad } from '../lib/format';
import { useUi } from '../state/UiContext';
import { Button } from '../components/Controls';

const fmtMs = (ms: number) => `${pad(Math.floor(ms / 60000))}:${pad(Math.floor((ms % 60000) / 1000))}.${Math.floor((ms % 1000) / 100)}`;

export function ClockApp() {
  const now = useNow(1000);
  const { notify } = useUi();

  const [swMs, setSwMs] = useState(0);
  const [swOn, setSwOn] = useState(false);
  const swBase = useRef(0);
  const swStart = useRef(0);

  useEffect(() => {
    if (!swOn) return;
    const id = window.setInterval(() => setSwMs(swBase.current + Date.now() - swStart.current), 80);
    return () => window.clearInterval(id);
  }, [swOn]);

  const swToggle = () => {
    if (swOn) {
      swBase.current += Date.now() - swStart.current;
      setSwOn(false);
      setSwMs(swBase.current);
    } else {
      swStart.current = Date.now();
      setSwOn(true);
    }
  };

  const swReset = () => {
    setSwOn(false);
    swBase.current = 0;
    setSwMs(0);
  };

  const [cdInput, setCdInput] = useState(60);
  const [cdLeft, setCdLeft] = useState(60);
  const [cdOn, setCdOn] = useState(false);

  useEffect(() => {
    if (!cdOn) return;
    const id = window.setInterval(() => setCdLeft(v => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cdOn]);

  useEffect(() => {
    if (cdOn && cdLeft === 0) {
      setCdOn(false);
      notify('タイマーが終了しました');
    }
  }, [cdOn, cdLeft, notify]);

  const cdToggle = () => {
    if (cdOn) {
      setCdOn(false);
      return;
    }
    setCdLeft(Math.min(3600, Math.max(1, cdInput || 60)));
    setCdOn(true);
  };

  return (
    <div className="clock-app">
      <div className="card hero">
        <motion.div key={now.getSeconds()} className="clock-big mono" initial={{ opacity: 0.55 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
          {now.toLocaleTimeString('ja-JP')}
        </motion.div>
        <div className="sub">{now.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</div>
      </div>
      <div className="grid2">
        <div className="card col">
          <h4>ストップウォッチ</h4>
          <div className="mono lg">{fmtMs(swMs)}</div>
          <div className="row">
            <Button onClick={swToggle}>{swOn ? '停止' : swMs ? '再開' : '開始'}</Button>
            <Button variant="outlined" onClick={swReset}>リセット</Button>
          </div>
        </div>
        <div className="card col">
          <h4>タイマー（秒）</h4>
          <div className="mono lg">{fmtSec(cdLeft)}</div>
          <div className="row">
            <input className="field sm" type="number" inputMode="numeric" min={1} max={3600} value={cdInput} onChange={e => setCdInput(Number(e.target.value))} />
            <Button onClick={cdToggle}>{cdOn ? '一時停止' : '開始'}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
