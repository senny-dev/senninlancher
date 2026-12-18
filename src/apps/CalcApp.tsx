import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface CalcState {
  expr: string;
  cur: string;
}

const SYM: Record<string, string> = { '÷': '/', '×': '*', '−': '-', '+': '+' };
const KEYS = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+'];

function step(s: CalcState, k: string): CalcState {
  if (k === 'C') return { expr: '', cur: '0' };
  if (k === '⌫') return { ...s, cur: s.cur.length > 1 ? s.cur.slice(0, -1) : '0' };
  if (k === '%') return { ...s, cur: String(parseFloat(s.cur) / 100) };
  if (k in SYM) return { expr: s.expr + s.cur + SYM[k], cur: '0' };
  if (k === '=') {
    let cur: string;
    try {
      const full = s.expr + s.cur;
      if (!/^[\d+\-*/.() ]+$/.test(full)) throw new Error('invalid');
      const r = Function(`"use strict";return (${full})`)() as number;
      cur = Number.isFinite(r) ? String(+r.toFixed(10)) : 'エラー';
    } catch {
      cur = 'エラー';
    }
    return { expr: '', cur };
  }
  if (k === '.' && s.cur.includes('.')) return s;
  return { ...s, cur: s.cur === '0' && k !== '.' ? k : s.cur + k };
}

export function CalcApp() {
  const [s, setS] = useState<CalcState>({ expr: '', cur: '0' });
  const press = (k: string) => setS(prev => step(prev, k));
  const shownExpr = s.expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');

  return (
    <div className="calc">
      <div className="calc-disp">
        <div className="calc-expr">{shownExpr}</div>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`${s.expr}|${s.cur}`}
            className="calc-val"
            initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {s.cur}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="calc-keys">
        {KEYS.map(k => (
          <motion.button
            key={k}
            type="button"
            whileTap={{ scale: 0.88 }}
            className={`calc-key ${k === 'C' ? 'clr' : '⌫%÷×−+'.includes(k) ? 'op' : ''}`}
            onClick={() => press(k)}
          >
            {k}
          </motion.button>
        ))}
        <motion.button type="button" whileTap={{ scale: 0.88 }} className="calc-key zero" onClick={() => press('0')}>0</motion.button>
        <motion.button type="button" whileTap={{ scale: 0.88 }} className="calc-key" onClick={() => press('.')}>.</motion.button>
        <motion.button type="button" whileTap={{ scale: 0.88 }} className="calc-key eq" onClick={() => press('=')}>=</motion.button>
      </div>
    </div>
  );
}
