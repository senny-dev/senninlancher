import { useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'motion/react';
import { useUi } from '../state/UiContext';
import { Icon, IconButton } from './Controls';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className="check" onClick={() => onChange(!checked)}>
      <span className={`box ${checked ? 'on' : ''}`}>{checked && <Icon name="check" size={16} />}</span>
      {label}
    </button>
  );
}

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  label: string;
  onChange: (v: number) => void;
}

export function Slider({ value, min, max, step = 1, label, onChange }: SliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pct = ((value - min) / (max - min)) * 100;

  const setFromX = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t = clamp((clientX - r.left) / r.width, 0, 1);
    const v = Math.round((min + t * (max - min)) / step) * step;
    onChange(clamp(v, min, max));
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setFromX(e.clientX);
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromX(e.clientX);
  };

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clamp(value + step, min, max));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clamp(value - step, min, max));
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={ref}
      className="slider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onKeyDown={onKey}
    >
      <div className="slider-track">
        <motion.span className="slider-active" animate={{ width: `${pct}%` }} transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }} />
      </div>
      <motion.span className="slider-thumb" animate={{ left: `${pct}%` }} transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }} />
    </div>
  );
}

export function Stepper({ value, min, max, step = 1, format, onChange }: { value: number; min: number; max: number; step?: number; format?: (n: number) => string; onChange: (v: number) => void }) {
  return (
    <div className="stepper">
      <IconButton icon="remove" label="減らす" onClick={() => onChange(clamp(value - step, min, max))} />
      <motion.span key={value} className="stepper-val" initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }}>
        {format ? format(value) : value}
      </motion.span>
      <IconButton icon="add" label="増やす" onClick={() => onChange(clamp(value + step, min, max))} />
    </div>
  );
}

function OptionSheet({ title, value, options, onPick }: { title: string; value: string; options: [string, string][]; onPick: (v: string) => void }) {
  return (
    <>
      <h3 className="st">{title}</h3>
      <div className="option-list" role="listbox" aria-label={title}>
        {options.map(([k, l]) => (
          <motion.button key={k} type="button" role="option" aria-selected={k === value} className={`option ${k === value ? 'on' : ''}`} whileTap={{ scale: 0.98 }} onClick={() => onPick(k)}>
            <Icon name={k === value ? 'radio_button_checked' : 'radio_button_unchecked'} />
            {l}
          </motion.button>
        ))}
      </div>
    </>
  );
}

export function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  const { openSheet, closeSheet } = useUi();
  const current = options.find(o => o[0] === value)?.[1] ?? '';
  return (
    <button
      type="button"
      className="select"
      aria-haspopup="listbox"
      onClick={() =>
        openSheet(
          <OptionSheet
            title={label}
            value={value}
            options={options}
            onPick={v => {
              onChange(v);
              closeSheet();
            }}
          />,
        )
      }
    >
      <span className="select-label">{label}</span>
      <span className="select-value">{current}</span>
      <Icon name="arrow_drop_down" />
    </button>
  );
}
