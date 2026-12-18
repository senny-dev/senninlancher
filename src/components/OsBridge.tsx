import { useEffect, useState } from 'react';
import { useUi } from '../state/UiContext';
import { Button, Icon } from './Controls';

export interface SelectOption {
  value: string;
  label: string;
  disabled: boolean;
  selected: boolean;
}

export interface SelectRequest {
  __wos: 'select';
  rid: string;
  multiple: boolean;
  groups: { label: string; options: SelectOption[] }[];
  values: string[];
}

/** 外部アプリの <select> を、OSの下からのシートで選ぶ */
function SelectSheet({ req, onDone }: { req: SelectRequest; onDone: (values: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>(req.values);
  const toggle = (v: string) =>
    setPicked(p => (p.includes(v) ? p.filter(x => x !== v) : [...p, v]));

  return (
    <div className="form os-select">
      <h3 className="st">{req.multiple ? '複数選択' : '選択してください'}</h3>
      <div className="os-select-list">
        {req.groups.map((g, gi) => (
          <div key={gi} className="os-select-group">
            {g.label && <p className="os-select-label">{g.label}</p>}
            {g.options.map(o => {
              const on = picked.includes(o.value);
              return (
                <button
                  key={o.value + gi}
                  type="button"
                  className="os-option"
                  role={req.multiple ? 'checkbox' : 'option'}
                  aria-checked={req.multiple ? on : undefined}
                  aria-selected={!req.multiple ? on : undefined}
                  disabled={o.disabled}
                  onClick={() => (req.multiple ? toggle(o.value) : onDone([o.value]))}
                >
                  <span className="grow">{o.label}</span>
                  {on && <Icon name={req.multiple ? 'check_box' : 'check'} size={20} />}
                  {req.multiple && !on && <Icon name="check_box_outline_blank" size={20} />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="row end">
        <Button variant="text" onClick={() => onDone(req.values)}>キャンセル</Button>
        {req.multiple && <Button onClick={() => onDone(picked)}>決定</Button>}
      </div>
    </div>
  );
}

/** iframe（外部アプリ）からの要求を受けて、OSのシートを開く */
export function OsBridgeHost() {
  const { openSheet, closeSheet } = useUi();

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data as SelectRequest | undefined;
      if (!d || d.__wos !== 'select' || !Array.isArray(d.groups)) return;
      const src = e.source as Window | null;
      openSheet(
        <SelectSheet
          req={d}
          onDone={values => {
            src?.postMessage({ __wos: 'select-result', rid: d.rid, values }, '*');
            closeSheet();
          }}
        />,
      );
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [openSheet, closeSheet]);

  return null;
}
