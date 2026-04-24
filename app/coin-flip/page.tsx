'use client';
import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { playCoinSpin, playCoinLand } from '../lib/sounds';

interface FlipEntry { result: 'Heads' | 'Tails'; ts: number; }

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Coin face: gold for heads, silver for tails
function CoinFace({ side }: { side: 'heads' | 'tails' }) {
  const isHeads = side === 'heads';
  return (
    <div style={{
      width: '100%', height: '100%',
      borderRadius: '50%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '2px',
      background: isHeads
        ? 'radial-gradient(circle at 35% 35%, #fef08a, #fbbf24 50%, #b45309)'
        : 'radial-gradient(circle at 35% 35%, #f1f5f9, #cbd5e1 50%, #475569)',
      boxShadow: isHeads
        ? 'inset 0 4px 14px rgba(255,255,255,0.55), inset 0 -4px 14px rgba(0,0,0,0.2), 0 0 0 6px #f59e0b, 0 0 0 8px #d97706'
        : 'inset 0 4px 14px rgba(255,255,255,0.55), inset 0 -4px 14px rgba(0,0,0,0.2), 0 0 0 6px #94a3b8, 0 0 0 8px #64748b',
    }}>
      <span style={{
        fontFamily: '"Georgia", "Times New Roman", serif',
        fontWeight: 900,
        fontSize: '3.8rem',
        lineHeight: 1,
        color: isHeads ? '#78350f' : '#1e293b',
        textShadow: isHeads
          ? '0 1px 2px rgba(255,255,255,0.5), 0 -1px 2px rgba(0,0,0,0.2)'
          : '0 1px 2px rgba(255,255,255,0.5), 0 -1px 2px rgba(0,0,0,0.2)',
        userSelect: 'none',
      }}>
        {isHeads ? 'H' : 'T'}
      </span>
      <span style={{
        fontFamily: '"Georgia", serif',
        fontWeight: 800,
        fontSize: '0.6rem',
        letterSpacing: '0.2em',
        color: isHeads ? '#92400e' : '#334155',
        userSelect: 'none',
      }}>
        {isHeads ? 'HEADS' : 'TAILS'}
      </span>
    </div>
  );
}

export default function CoinFlip() {
  const [flipping, setFlipping] = useState(false);
  const [result,   setResult]   = useState<'Heads' | 'Tails' | null>(null);
  const [history,  setHistory]  = useState<FlipEntry[]>([]);
  const [heads,    setHeads]    = useState(0);
  const [tails,    setTails]    = useState(0);

  const coinRef   = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const rafRef    = useRef<number>(0);

  const flip = useCallback(() => {
    if (flipping) return;
    cancelAnimationFrame(rafRef.current);
    setFlipping(true);
    setResult(null);
    playCoinSpin(1900);

    const isHeads   = Math.random() < 0.5;
    const duration  = 1900;
    const startTime = performance.now();
    // 5 full X-axis rotations + face offset (0=heads, 180=tails)
    const totalRotX = 5 * 360 + (isHeads ? 0 : 180);

    const animate = (now: number) => {
      const t      = Math.min((now - startTime) / duration, 1);
      const eased  = easeInOutCubic(t);
      const height = Math.sin(Math.PI * t) * 160;
      const rotX   = totalRotX * eased;

      if (coinRef.current)
        coinRef.current.style.transform = `translateY(${-height}px) rotateX(${rotX}deg)`;

      if (shadowRef.current) {
        const s = Math.max(0.2, 1 - height / 220);
        const o = Math.max(0.04, 0.3 - height / 650);
        shadowRef.current.style.transform = `translateX(-50%) scale(${s})`;
        shadowRef.current.style.opacity   = String(o);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        playCoinLand();
        const res: 'Heads' | 'Tails' = isHeads ? 'Heads' : 'Tails';
        setResult(res);
        setFlipping(false);
        setHistory(prev => [{ result: res, ts: Date.now() }, ...prev].slice(0, 50));
        if (res === 'Heads') setHeads(c => c + 1); else setTails(c => c + 1);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  }, [flipping]);

  const total        = heads + tails;
  const headsPercent = total > 0 ? Math.round((heads / total) * 100) : 50;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-4">
        <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-100 border-2 border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md">
          ← Back
        </Link>
      </div>
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-yellow-600 mb-1 flex items-center justify-center gap-2">
          <img src="/assets/coin.gif" alt="coin" style={{ height: '2.5rem', display: 'inline' }} />
          Coin Flip
        </h1>
        <p className="text-slate-600">Flip the coin and watch it soar!</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Coin */}
        <div className="bg-white rounded-3xl border-2 border-yellow-100 shadow-sm p-8 flex flex-col items-center gap-6">

          {/* Stage — extra height so coin can fly up */}
          <div className="relative flex items-end justify-center" style={{ width: '200px', height: '240px' }}>

            {/* The coin — perspective + preserve-3d */}
            <div style={{ perspective: '900px', width: '170px', height: '170px', flexShrink: 0 }}>
              <div
                ref={coinRef}
                onClick={flip}
                style={{
                  width: '170px', height: '170px',
                  position: 'relative',
                  transformStyle: 'preserve-3d',
                  cursor: flipping ? 'default' : 'pointer',
                }}
              >
                {/* Heads — front face */}
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden' }}>
                  <CoinFace side="heads" />
                </div>
                {/* Tails — pre-rotated so rotateX(180) reveals it */}
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateX(180deg)' }}>
                  <CoinFace side="tails" />
                </div>
              </div>
            </div>

            {/* Shadow on the ground */}
            <div
              ref={shadowRef}
              style={{
                position: 'absolute', bottom: '-8px', left: '50%',
                transform: 'translateX(-50%) scale(1)',
                width: '140px', height: '18px',
                borderRadius: '50%',
                background: 'radial-gradient(ellipse, rgba(0,0,0,0.2) 0%, transparent 72%)',
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Result */}
          <div className="h-10 flex items-center justify-center">
            {result && !flipping && (
              <div className="animate-winner-pop">
                <span className={`text-2xl font-extrabold ${result === 'Heads' ? 'text-yellow-600' : 'text-slate-600'}`}>
                  {result === 'Heads' ? 'Heads!' : 'Tails!'}
                </span>
              </div>
            )}
            {flipping && <p className="text-slate-400 text-sm animate-pulse">In the air…</p>}
            {!result && !flipping && (
              <p className="text-slate-400 text-sm">Click the coin or button!</p>
            )}
          </div>

          <button onClick={flip} disabled={flipping}
            className="px-10 py-3 rounded-full bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-white font-bold text-lg shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5">
            {flipping ? '🌀 Flipping…' : 'Flip!'}
          </button>

          {/* Stats */}
          {total > 0 && (
            <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100">
              <div className="flex justify-between text-sm font-bold mb-2">
                <span className="text-yellow-600">Heads — {heads}</span>
                <span className="text-slate-600">Tails — {tails}</span>
              </div>
              <div className="h-3 bg-slate-300 rounded-full overflow-hidden">
                <div className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                  style={{ width: `${headsPercent}%` }} />
              </div>
              <p className="text-xs text-slate-400 text-center mt-1.5">
                {headsPercent}% Heads · {100 - headsPercent}% Tails · {total} total
              </p>
            </div>
          )}
        </div>

        {/* History */}
        <div className="bg-white rounded-3xl border-2 border-yellow-100 shadow-sm p-6">
          <h2 className="font-extrabold text-slate-700 mb-4 text-lg">Flip History</h2>
          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <img src="/assets/coin.gif" alt="coin" className="h-14 mx-auto mb-3" />
              <p className="text-sm">No flips yet!</p>
            </div>
          ) : (
            <ul className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {history.map((h, i) => (
                <li key={h.ts}
                  className={`flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-semibold ${
                    i === 0
                      ? h.result === 'Heads'
                        ? 'bg-yellow-50 border-2 border-yellow-200'
                        : 'bg-slate-100 border-2 border-slate-200'
                      : 'bg-slate-50 border border-slate-100'
                  }`}>
                  <span className={h.result === 'Heads' ? 'text-yellow-700' : 'text-slate-700'}>
                    {h.result === 'Heads' ? '🟡' : '⚪'} {h.result}
                  </span>
                  <span className="text-slate-400 text-xs font-normal">
                    {new Date(h.ts).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {history.length > 0 && (
            <button onClick={() => { setHistory([]); setHeads(0); setTails(0); setResult(null); }}
              className="mt-3 text-xs text-slate-400 hover:text-red-400 transition-colors">
              Clear history
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
