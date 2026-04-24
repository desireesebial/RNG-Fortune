'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import WinnerModal from '../components/WinnerModal';
import { playWheelSpin } from '../lib/sounds';

const COLORS = [
  '#FF8B8B', '#4ECDC4', '#74B9FF', '#A8E6CF', '#FFD93D',
  '#C3A6FF', '#98D8C8', '#FFC3A0', '#DDA0DD', '#82E0AA',
  '#F0A500', '#E17055', '#6C5CE7', '#A29BFE', '#FD79A8',
];

export default function SpinWheel() {
  const [names,     setNames]     = useState(['Alice', 'Bob', 'Charlie', 'Diana', 'Eve']);
  const [input,     setInput]     = useState('');
  const [spinning,  setSpinning]  = useState(false);
  const [winner,    setWinner]    = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const canvasRef      = useRef<HTMLCanvasElement>(null);
  const rotRef         = useRef(0);
  const isSpinningRef  = useRef(false);
  const idleRafRef     = useRef<number>(0);
  const namesRef       = useRef(names);

  // keep namesRef in sync
  useEffect(() => { namesRef.current = names; }, [names]);

  const drawWheel = useCallback((angleDeg: number, hiQ = true) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w  = canvas.width;
    const cx = w / 2, cy = w / 2, r = w / 2 - 6;
    const n  = namesRef.current.length;
    if (n === 0) { ctx.clearRect(0, 0, w, w); return; }

    const arc    = (2 * Math.PI) / n;
    const startR = (angleDeg * Math.PI) / 180;

    ctx.clearRect(0, 0, w, w);

    // Shadow background — skip during idle for performance
    if (hiQ) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur  = 22;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.restore();
    }

    // Count-based max font size (same for all segments)
    const byCount = Math.max(11, Math.min(22, 200 / n));

    for (let i = 0; i < n; i++) {
      const start = startR + i * arc;
      const end   = start + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth   = 2.5;
      ctx.stroke();

      // Per-segment font size — long names shrink only their own label
      const name   = namesRef.current[i];
      const byLen  = Math.max(11, Math.min(22, 110 / Math.max(4, name.length)));
      const fs     = Math.min(byCount, byLen);
      const label  = name.length > 14 ? name.slice(0, 14) + '…' : name;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + arc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#1e293b';
      ctx.font      = `bold ${fs}px ui-rounded, system-ui, sans-serif`;
      if (hiQ) { ctx.shadowColor = 'rgba(255,255,255,0.6)'; ctx.shadowBlur = 4; }
      ctx.fillText(label, r - 18, fs / 3);
      ctx.restore();
    }

    // Center cap
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    if (hiQ) { ctx.shadowColor = 'rgba(0,0,0,0.12)'; ctx.shadowBlur = 10; }
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.font         = '15px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍀', cx, cy);
  }, []); // no deps — reads namesRef directly

  // Idle slow rotation
  useEffect(() => {
    const loop = () => {
      if (!isSpinningRef.current && document.visibilityState === 'visible') {
        rotRef.current += 0.18;
        drawWheel(rotRef.current, false); // low-quality during idle
      }
      idleRafRef.current = requestAnimationFrame(loop);
    };
    idleRafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(idleRafRef.current);
  }, [drawWheel]);

  const spin = useCallback(() => {
    if (isSpinningRef.current || namesRef.current.length < 2) return;
    isSpinningRef.current = true;
    setSpinning(true);
    setWinner(null);

    const n         = namesRef.current.length;
    playWheelSpin(5000, n);
    const winnerIdx = Math.floor(Math.random() * n);
    const segDeg    = 360 / n;
    const cur       = ((rotRef.current % 360) + 360) % 360;
    let   target    = (270 - winnerIdx * segDeg - segDeg / 2 + 3600) % 360;
    let   delta     = target - cur;
    if (delta < 0) delta += 360;
    const totalSpin = 360 * 7 + delta;
    const startRot  = rotRef.current;
    const duration  = 5000;
    const startTime = performance.now();
    const easeOut   = (t: number) => 1 - Math.pow(1 - t, 4);

    const animate = (now: number) => {
      const t       = Math.min((now - startTime) / duration, 1);
      rotRef.current = startRot + totalSpin * easeOut(t);
      drawWheel(rotRef.current);
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        isSpinningRef.current = false;
        setSpinning(false);
        const w = namesRef.current[winnerIdx];
        setWinner(w);
        setShowModal(true);
      }
    };
    requestAnimationFrame(animate);
  }, [drawWheel]);

  const addName = () => {
    const n = input.trim();
    if (!n || names.includes(n) || names.length >= 15) return;
    setNames(p => [...p, n]);
    setInput('');
    setWinner(null);
  };

  const removeName = (i: number) => {
    setNames(p => p.filter((_, idx) => idx !== i));
    setWinner(null);
  };

  const removeWinner = () => {
    if (!winner) return;
    setNames(p => p.filter(n => n !== winner));
    setWinner(null);
  };

  return (
    <>
      {showModal && winner && (
        <WinnerModal
          title={winner}
          subtitle="Wheel Winner!"
          emoji="🎡"
          onClose={() => setShowModal(false)}
          actionLabel={`Remove "${winner}" from wheel`}
          onAction={() => setNames(p => p.filter(n => n !== winner))}
        />
      )}

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-4">
          <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-100 border-2 border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md">
            ← Back
          </Link>
        </div>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-orange-600 mb-1">🎡 Spin the Wheel</h1>
          <p className="text-slate-600">Add names and let fate decide!</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Wheel */}
          <div className="flex flex-col items-center gap-4">
            <div className="wheel-wrapper">
              <div className="wheel-pointer" />
              <canvas
                ref={canvasRef}
                width={400} height={400}
                className="rounded-full cursor-pointer"
                style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.14)', maxWidth: '100%', height: 'auto' }}
                onClick={spin}
              />
            </div>

            {/* Spin button — outside the wheel */}
            <button
              onClick={spin}
              disabled={spinning || names.length < 2}
              className="px-12 py-3 rounded-full bg-orange-400 hover:bg-orange-500 disabled:opacity-50 text-white font-bold text-lg shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
            >
              {spinning ? '🌀 Spinning…' : '🎰 Spin!'}
            </button>

            {names.length < 2 && (
              <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-4 py-1.5">
                ⚠️ Add at least 2 names to spin
              </p>
            )}

            {/* Winner strip */}
            {winner && !spinning && (
              <div className="animate-slide-up text-center bg-white border-2 border-orange-200 rounded-3xl px-6 py-4 shadow-sm w-full">
                <p className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-1">Winner!</p>
                <p className="text-2xl font-extrabold text-orange-700 mb-3">🏆 {winner}</p>
                <button
                  onClick={removeWinner}
                  className="text-xs px-4 py-1.5 rounded-full bg-red-100 hover:bg-red-200 text-red-600 font-semibold transition-colors"
                >
                  Remove &quot;{winner}&quot; from wheel
                </button>
              </div>
            )}
          </div>

          {/* Name manager */}
          <div className="bg-white rounded-3xl border-2 border-orange-100 shadow-sm p-6">
            <h2 className="font-extrabold text-slate-700 mb-4 text-lg">
              Participants <span className="text-slate-400 font-normal text-sm">({names.length}/15)</span>
            </h2>

            <div className="flex gap-2 mb-4">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addName()}
                placeholder="Add a name…"
                className="flex-1 px-4 py-2.5 rounded-xl border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-300 text-sm bg-orange-50"
              />
              <button
                onClick={addName}
                disabled={names.length >= 15}
                className="px-4 py-2.5 rounded-xl bg-orange-400 hover:bg-orange-500 text-white font-bold text-sm transition-colors disabled:opacity-50"
              >
                Add
              </button>
            </div>

            <ul className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {names.map((name, i) => (
                <li key={i} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-orange-50 border border-orange-100">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0"
                    style={{ background: COLORS[i % COLORS.length] }}
                  >
                    {i + 1}
                  </span>
                  <span className="flex-1 text-sm font-semibold text-slate-700">{name}</span>
                  <button onClick={() => removeName(i)}
                    className="text-slate-300 hover:text-red-400 transition-colors text-sm font-bold">
                    ✕
                  </button>
                </li>
              ))}
            </ul>

            {names.length > 0 && (
              <button
                onClick={() => { setNames([]); setWinner(null); }}
                className="mt-3 text-xs text-slate-400 hover:text-red-400 transition-colors"
              >
                Clear all
              </button>
            )}

          </div>
        </div>
      </div>
    </>
  );
}
