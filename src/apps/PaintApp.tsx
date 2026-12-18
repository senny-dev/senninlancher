import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'motion/react';
import { Button } from '../components/Controls';
import { useUi } from '../state/UiContext';

interface Pt {
  x: number;
  y: number;
}

export function PaintApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const drawing = useRef(false);
  const last = useRef<Pt | null>(null);
  const [color, setColor] = useState('#0b57d0');
  const [size, setSize] = useState(6);
  const colorRef = useRef(color);
  const sizeRef = useRef(size);
  const { notify } = useUi();

  useEffect(() => {
    colorRef.current = color;
    sizeRef.current = size;
  }, [color, size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    ctxRef.current = canvas.getContext('2d');

    const fit = () => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const w = wrap.clientWidth || 320;
      const h = Math.round(Math.min(Math.max(w * 0.6, 240), 620));
      const prev = document.createElement('canvas');
      prev.width = canvas.width;
      prev.height = canvas.height;
      prev.getContext('2d')?.drawImage(canvas, 0, 0);
      canvas.style.height = `${h}px`;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(prev, 0, 0, w, h);
    };

    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const pos = (e: ReactPointerEvent<HTMLCanvasElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
  };

  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const prev = last.current;
    const ctx = ctxRef.current;
    if (!drawing.current || !prev || !ctx) return;
    const p = pos(e);
    ctx.strokeStyle = colorRef.current;
    ctx.lineWidth = sizeRef.current;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const onUp = () => {
    drawing.current = false;
  };

  const clear = () => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  };

  const save = () => {
    canvasRef.current?.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `paint_${Date.now()}.png`;
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify('画像を保存しました');
    }, 'image/png');
  };

  return (
    <div className="paint">
      <div className="toolbar">
        <label className="swatch-pick">
          <input type="color" value={color} aria-label="色" onChange={e => setColor(e.target.value)} />
        </label>
        <motion.span className="brush-dot" animate={{ width: size, height: size, background: color }} transition={{ type: 'spring', stiffness: 400, damping: 28 }} />
        <label className="lbl-inline">
          太さ
          <input type="range" min={1} max={30} value={size} onChange={e => setSize(Number(e.target.value))} />
        </label>
        <span className="grow" />
        <Button variant="outlined" onClick={clear}>消去</Button>
        <Button onClick={save}>PNG保存</Button>
      </div>
      <div className="canvas-wrap" ref={wrapRef}>
        <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      </div>
    </div>
  );
}
