import { useMemo } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { copyText } from '../lib/format';

const TOKENS: [string, string][] = [
  ['Primary', '--primary'],
  ['Primary Container', '--pc'],
  ['Secondary Container', '--sc'],
  ['Surface', '--surface'],
  ['Surface Container', '--surface-2'],
  ['On Surface', '--on-surface'],
  ['Outline', '--outline'],
  ['Error', '--err'],
];

export function PaletteApp() {
  const { state } = useAppState();
  const { notify } = useUi();
  const colors = useMemo(() => {
    const cs = getComputedStyle(document.documentElement);
    return TOKENS.map(([name, v]) => ({ name, hex: cs.getPropertyValue(v).trim() }));
  }, [state.theme, state.mode]);

  const copy = (hex: string) => {
    copyText(hex).then(ok => notify(ok ? `${hex} をコピーしました` : 'コピーに失敗しました'));
  };

  return (
    <div>
      <p className="sub">カードをタップするとHEXコードをコピーします</p>
      <div className="pal">
        {colors.map((c, i) => (
          <motion.button
            key={c.name}
            type="button"
            className="pal-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => copy(c.hex)}
          >
            <span className="pal-sw" style={{ background: c.hex }} />
            <span className="pal-m">
              <b>{c.name}</b>
              <code>{c.hex}</code>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
