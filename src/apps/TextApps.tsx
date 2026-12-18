import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '../components/Controls';
import { useUi } from '../state/UiContext';
import { copyText } from '../lib/format';

export function JsonApp() {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const { notify } = useUi();

  const run = (mode: 'fmt' | 'min') => {
    try {
      setText(JSON.stringify(JSON.parse(text), null, mode === 'fmt' ? 2 : 0));
      setError('');
    } catch (e) {
      setError(`JSON構文エラー: ${(e as Error).message}`);
    }
  };

  return (
    <div className="form">
      <textarea className="field area mono" value={text} spellCheck={false} placeholder='{"name":"Workspace OS"}' onChange={e => setText(e.target.value)} />
      <div className="row wrap">
        <Button onClick={() => run('fmt')}>整形</Button>
        <Button variant="tonal" onClick={() => run('min')}>圧縮</Button>
        <Button variant="outlined" onClick={() => copyText(text).then(ok => notify(ok ? 'JSONをコピーしました' : 'コピーに失敗しました'))}>コピー</Button>
      </div>
      <AnimatePresence>
        {error && (
          <motion.p key="err" className="err" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CounterApp() {
  const [text, setText] = useState('');
  const stats: [string, number][] = [
    ['文字数', [...text].length],
    ['空白を除く', text.replace(/\s/g, '').length],
    ['行数', text ? text.split(/\r?\n/).length : 0],
    ['単語数', text.trim() ? text.trim().split(/\s+/).length : 0],
  ];
  return (
    <div className="form">
      <textarea className="field area" placeholder="テキストを入力" value={text} onChange={e => setText(e.target.value)} />
      <div className="stats">
        {stats.map(([label, v]) => (
          <div key={label} className="stat">
            <motion.b key={v} initial={{ y: 6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }}>
              {v}
            </motion.b>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Base64App() {
  const [src, setSrc] = useState('');
  const [out, setOut] = useState('');
  const [error, setError] = useState('');
  const { notify } = useUi();

  const encode = () => {
    try {
      const bytes = new TextEncoder().encode(src);
      let bin = '';
      bytes.forEach(b => {
        bin += String.fromCharCode(b);
      });
      setOut(btoa(bin));
      setError('');
    } catch {
      setError('エンコードに失敗しました');
    }
  };

  const decode = () => {
    try {
      const bin = atob(src.trim());
      setOut(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
      setError('');
    } catch {
      setError('無効なBase64文字列です');
    }
  };

  return (
    <div className="form">
      <textarea className="field area mono" placeholder="テキストまたはBase64を入力" value={src} onChange={e => setSrc(e.target.value)} />
      <div className="row wrap">
        <Button onClick={encode}>エンコード</Button>
        <Button variant="tonal" onClick={decode}>デコード</Button>
        <Button variant="outlined" onClick={() => copyText(out).then(ok => notify(ok ? '結果をコピーしました' : 'コピーに失敗しました'))}>結果をコピー</Button>
      </div>
      <textarea className="field area mono" readOnly placeholder="結果" value={out} />
      {error && <p className="err">{error}</p>}
    </div>
  );
}
