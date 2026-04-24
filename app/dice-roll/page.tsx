'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { playDiceRoll, playDiceSettle } from '../lib/sounds';

const DOTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 22], [75, 22], [25, 50], [75, 50], [25, 78], [75, 78]],
};

const FACE_COLORS = ['#dbeafe', '#e0e7ff', '#fce7f3', '#d1fae5', '#fef3c7', '#fee2e2'];

const FACE_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0,    y: 0   },
  2: { x: -90,  y: 0   },
  3: { x: 0,    y: 90  },
  4: { x: 0,    y: -90 },
  5: { x: 90,   y: 0   },
  6: { x: 0,    y: 180 },
};

function DieFace({ value, size = 110 }: { value: number; size?: number }) {
  const dots = DOTS[value] || [];
  const r = size * 0.09;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <rect x="2" y="2" width="96" height="96" rx="18" ry="18"
        fill={FACE_COLORS[(value - 1) % FACE_COLORS.length]}
        stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={r * (100 / size)} fill="#334155" />
      ))}
    </svg>
  );
}

interface HistoryEntry { dice: number[]; sum: number; ts: number; }

const FACE_NAMES = ['front', 'top', 'right', 'left', 'bottom', 'back'] as const;
const FACE_VALUES = [1, 2, 3, 4, 5, 6] as const;

export default function DiceRoll() {
  const [diceCount, setDiceCount] = useState(2);
  const [rolling,   setRolling]   = useState(false);
  const [history,   setHistory]   = useState<HistoryEntry[]>([]);
  const [results,   setResults]   = useState<number[]>([]);
  const [hasRolled, setHasRolled] = useState(false);

  // Stored accumulated rotations per die (for settle alignment)
  const accRot = useRef([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]);
  // Direct refs to dice cube DOM elements (for idle rAF)
  const diceElemRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const rollingRef   = useRef(false);
  const idleRafRef   = useRef<number>(0);

  // Idle: slowly rotate all dice — only before the first roll
  const idleX = useRef(0);
  const idleY = useRef(0);

  useEffect(() => {
    if (hasRolled) {
      cancelAnimationFrame(idleRafRef.current);
      return;
    }
    const loop = () => {
      if (!rollingRef.current && document.visibilityState === 'visible') {
        idleX.current += 0.30;
        idleY.current += 0.48;
        diceElemRefs.current.forEach((el, i) => {
          if (el) {
            el.style.transform  = `rotateX(${idleX.current + i * 40}deg) rotateY(${idleY.current + i * 25}deg)`;
            el.style.transition = 'none';
          }
        });
      }
      idleRafRef.current = requestAnimationFrame(loop);
    };
    idleRafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(idleRafRef.current);
  }, [hasRolled]);

  const roll = useCallback(() => {
    if (rollingRef.current) return;
    rollingRef.current = true;
    setRolling(true);
    setResults([]);
    playDiceRoll();

    const newResults = Array.from({ length: diceCount }, () => Math.ceil(Math.random() * 6));

    // --- Phase 1: tumble via CSS transition ---
    const tumbles = newResults.map((_, i) => {
      const cur = accRot.current[i];
      const tx = cur.x + 540 + Math.random() * 180;
      const ty = cur.y + 360 + Math.random() * 180;
      return `rotateX(${tx}deg) rotateY(${ty}deg)`;
    });
    // Apply transform on dice elems directly so idle doesn't fight
    diceElemRefs.current.forEach((el, i) => {
      if (el && i < diceCount) {
        el.style.transition = 'transform 1.1s cubic-bezier(0.17,0.67,0.3,1)';
        el.style.transform  = tumbles[i];
      }
    });

    setTimeout(() => {
      // --- Phase 2: settle on correct face ---
      playDiceSettle();
      const finals = newResults.map((v, i) => {
        const face = FACE_ROTATIONS[v];
        // Align to nearest 360° boundary + face offset
        const nx = Math.round(accRot.current[i].x / 360) * 360 + face.x;
        const ny = Math.round(accRot.current[i].y / 360) * 360 + face.y;
        accRot.current[i] = { x: nx, y: ny };
        return `rotateX(${nx}deg) rotateY(${ny}deg)`;
      });

      diceElemRefs.current.forEach((el, i) => {
        if (el && i < diceCount) {
          el.style.transition = 'transform 0.5s ease-out';
          el.style.transform  = finals[i];
        }
      });

      setTimeout(() => {
        // Sync idle base to settled position
        idleX.current = accRot.current[0].x;
        idleY.current = accRot.current[0].y;

        setResults(newResults);
        setHasRolled(true);
        rollingRef.current = false;
        setRolling(false);
        const sum = newResults.reduce((a, b) => a + b, 0);
        const entry: HistoryEntry = { dice: newResults, sum, ts: Date.now() };
        setHistory(prev => [entry, ...prev].slice(0, 20));
      }, 600);
    }, 1150);
  }, [diceCount]);

  const latestResult = results.length > 0 ? results.slice(0, diceCount) : null;
  const sum = latestResult ? latestResult.reduce((a, b) => a + b, 0) : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-4">
        <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-100 border-2 border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md">
          ← Back
        </Link>
      </div>
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-purple-700 mb-1">🎲 Dice Roll</h1>
        <p className="text-slate-600">Roll the dice and test your luck!</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Dice panel */}
        <div className="bg-white rounded-3xl border-2 border-purple-100 shadow-sm p-8 flex flex-col items-center gap-6">
          {/* Dice count */}
          <div className="flex items-center gap-3 bg-purple-50 rounded-2xl px-4 py-2">
            <span className="text-sm font-bold text-purple-700">Dice:</span>
            {[1, 2, 3].map(n => (
              <button key={n}
                onClick={() => { setDiceCount(n); setResults([]); }}
                className={`w-8 h-8 rounded-full font-bold text-sm transition-all ${diceCount === n ? 'bg-purple-500 text-white shadow-sm' : 'text-purple-600 hover:bg-purple-200'}`}>
                {n}
              </button>
            ))}
          </div>

          {/* Dice display — 3D cube for idle/rolling, flat face for result */}
          <div className="flex gap-6 flex-wrap justify-center" style={{ padding: '16px 8px' }}>
            {Array.from({ length: diceCount }, (_, i) => {
              const showFlat = results.length > 0 && !rolling && i < results.length;
              return (
                <div key={i} style={{ position: 'relative', width: '120px', height: '120px' }}>
                  {/* 3D cube always mounted so ref stays valid */}
                  <div className="dice-scene" style={{ visibility: showFlat ? 'hidden' : 'visible' }}>
                    <div
                      ref={el => { diceElemRefs.current[i] = el; }}
                      className="dice-cube"
                    >
                      {FACE_VALUES.map((v, fi) => (
                        <div key={v} className={`dice-face ${FACE_NAMES[fi]}`}>
                          <DieFace value={v} size={110} />
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Flat result face — always matches the rolled number */}
                  {showFlat && (
                    <div style={{
                      position: 'absolute', inset: 0,
                      borderRadius: '18px',
                      boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
                      overflow: 'hidden',
                      animationName: 'winner-pop',
                      animationDuration: '0.4s',
                      animationTimingFunction: 'ease',
                      animationFillMode: 'both',
                    }}>
                      <DieFace value={results[i]} size={120} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Sum */}
          {sum !== null && diceCount > 1 && (
            <div className="text-center animate-slide-up">
              <span className="text-xs font-bold text-purple-400 uppercase tracking-wide">Total</span>
              <div className="text-4xl font-extrabold text-purple-700">{sum}</div>
            </div>
          )}

          <button onClick={roll} disabled={rolling}
            className="px-10 py-3 rounded-full bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white font-bold text-lg shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5">
            {rolling ? '🎲 Rolling…' : '🎲 Roll!'}
          </button>

        </div>

        {/* History */}
        <div className="bg-white rounded-3xl border-2 border-purple-100 shadow-sm p-6">
          <h2 className="font-extrabold text-slate-700 mb-4 text-lg">Roll History</h2>
          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <div className="text-4xl mb-2">🎲</div>
              <p className="text-sm">No rolls yet — start rolling!</p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {history.map((h, i) => (
                <li key={h.ts}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${i === 0 ? 'bg-purple-50 border-purple-200' : 'bg-slate-50 border-slate-100'}`}>
                  <div className="flex items-center gap-1.5">
                    {h.dice.map((d, di) => (
                      <span key={di} className="text-2xl">
                        {['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][d]}
                      </span>
                    ))}
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-purple-700 text-lg">{h.sum}</div>
                    <div className="text-xs text-slate-400">{new Date(h.ts).toLocaleTimeString()}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {history.length > 0 && (
            <button onClick={() => setHistory([])}
              className="mt-3 text-xs text-slate-400 hover:text-red-400 transition-colors">
              Clear history
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
