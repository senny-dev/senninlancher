import { useState } from 'react';
import { motion } from 'motion/react';
import { Icon } from '../components/Controls';

type Category = 'len' | 'wt' | 'temp';

const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'len', label: '長さ' },
  { id: 'wt', label: '重さ' },
  { id: 'temp', label: '温度' },
];

const UNITS: Record<Exclude<Category, 'temp'>, [string, string, number][]> = {
  len: [
    ['m', 'メートル (m)', 1],
    ['cm', 'センチメートル (cm)', 0.01],
    ['km', 'キロメートル (km)', 1000],
    ['in', 'インチ (in)', 0.0254],
    ['ft', 'フィート (ft)', 0.3048],
  ],
  wt: [
    ['kg', 'キログラム (kg)', 1],
    ['g', 'グラム (g)', 0.001],
    ['lb', 'ポンド (lb)', 0.45359237],
    ['oz', 'オンス (oz)', 0.028349523125],
  ],
};

const TEMPS: [string, string][] = [
  ['c', '摂氏 (°C)'],
  ['f', '華氏 (°F)'],
  ['k', 'ケルビン (K)'],
];

function unitsOf(c: Category): [string, string][] {
  return c === 'temp' ? TEMPS : UNITS[c].map(([k, l]): [string, string] => [k, l]);
}

function convert(v: number, cat: Category, from: string, to: string) {
  if (cat === 'temp') {
    const c = from === 'c' ? v : from === 'f' ? ((v - 32) * 5) / 9 : v - 273.15;
    return to === 'c' ? c : to === 'f' ? (c * 9) / 5 + 32 : c + 273.15;
  }
  const table = UNITS[cat];
  const factor = (u: string) => table.find(x => x[0] === u)?.[2] ?? 1;
  return (v * factor(from)) / factor(to);
}

export function ConverterApp() {
  const [cat, setCat] = useState<Category>('len');
  const [from, setFrom] = useState('m');
  const [to, setTo] = useState('ft');
  const [value, setValue] = useState('1');
  const [spin, setSpin] = useState(0);
  const units = unitsOf(cat);

  const pick = (c: Category) => {
    const list = unitsOf(c);
    setCat(c);
    setFrom(list[0][0]);
    setTo(list[1][0]);
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    setSpin(s => s + 180);
  };

  const n = parseFloat(value);
  const out = Number.isFinite(n) ? String(+convert(n, cat, from, to).toFixed(6)) : '';

  return (
    <div className="converter">
      <div className="chips">
        {CATEGORIES.map(c => (
          <motion.button key={c.id} type="button" className={`chip ${c.id === cat ? 'sel' : ''}`} whileTap={{ scale: 0.94 }} onClick={() => pick(c.id)}>
            {c.label}
          </motion.button>
        ))}
      </div>

      <div className="conv">
        <div className="conv-col">
          <span className="lbl-s">変換元</span>
          <input className="field" type="number" inputMode="decimal" value={value} onChange={e => setValue(e.target.value)} />
          <select className="field" value={from} onChange={e => setFrom(e.target.value)}>
            {units.map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </div>
        <motion.button type="button" className="swap" aria-label="入れ替え" animate={{ rotate: spin }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} onClick={swap}>
          <Icon name="swap_horiz" />
        </motion.button>
        <div className="conv-col">
          <span className="lbl-s">変換後</span>
          <motion.div key={`${out}-${to}`} className="field conv-out" initial={{ opacity: 0.3, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            {out || '—'}
          </motion.div>
          <select className="field" value={to} onChange={e => setTo(e.target.value)}>
            {units.map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
