'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import WinnerModal from '../components/WinnerModal';
import { playCountdownBeep, startRaceAmbient, stopRaceAmbient, playDuckFinish } from '../lib/sounds';

const LANE_COLORS = [
  '#bae6fd', '#a5f3fc', '#99f6e4', '#bbf7d0', '#fde68a',
  '#fecaca', '#ddd6fe', '#fbcfe8',
];
const LANE_DARK = [
  '#38bdf8', '#22d3ee', '#2dd4bf', '#4ade80', '#fbbf24',
  '#f87171', '#a78bfa', '#f472b6',
];

interface Duck {
  id: string;
  name: string;
  speed: number; // animation duration in seconds (higher = slower)
  finishOrder: number;
  finished: boolean;
}

export default function DuckRace() {
  const [names,     setNames]     = useState(['Donald', 'Daffy', 'Quackers', 'Waddles']);
  const [input,     setInput]     = useState('');
  const [ducks,     setDucks]     = useState<Duck[]>([]);
  const [racing,    setRacing]    = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [winner,    setWinner]    = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const timersRef      = useRef<(ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>)[]>([]);
  const finishOrderRef = useRef(0);

  useEffect(() => () => {
    timersRef.current.forEach(t => { clearTimeout(t); clearInterval(t); });
    stopRaceAmbient();
  }, []);

  const addName = () => {
    const v = input.trim();
    if (!v || names.includes(v) || names.length >= 8) return;
    setNames(p => [...p, v]);
    setInput('');
  };

  const removeName = (i: number) => {
    if (!racing && countdown === null) setNames(p => p.filter((_, idx) => idx !== i));
  };

  const clearAll = () => {
    timersRef.current.forEach(t => { clearTimeout(t); clearInterval(t); });
    stopRaceAmbient();
    setRacing(false);
    setCountdown(null);
    setDucks([]);
    setWinner(null);
    setShowModal(false);
    finishOrderRef.current = 0;
  };

  const startRace = () => {
    if (names.length < 2 || racing || countdown !== null) return;
    clearAll();
    setWinner(null);
    setShowModal(false);

    setCountdown(3);
    playCountdownBeep(3);
    const t1 = setTimeout(() => { setCountdown(2); playCountdownBeep(2); }, 1000);
    const t2 = setTimeout(() => { setCountdown(1); playCountdownBeep(1); }, 2000);
    const t3 = setTimeout(() => { setCountdown(null); playCountdownBeep(0); launchRace(); }, 3000);
    timersRef.current.push(t1, t2, t3);
  };

  const launchRace = () => {
    finishOrderRef.current = 0;
    const newDucks: Duck[] = names.map((name, i) => ({
      id: `${i}-${Date.now()}`,
      name,
      // Slow race: 10–18 seconds, each duck gets unique random speed
      speed: 10 + Math.random() * 8,
      finished: false,
      finishOrder: 0,
    }));
    setDucks(newDucks);
    setRacing(true);
    startRaceAmbient();

    newDucks.forEach(duck => {
      const t = setTimeout(() => {
        finishOrderRef.current += 1;
        const order = finishOrderRef.current;
        setDucks(prev => prev.map(d => d.id === duck.id ? { ...d, finished: true, finishOrder: order } : d));

        playDuckFinish(order);

        if (order === 1) {
          setWinner(duck.name);
        }

        if (order === newDucks.length) {
          setRacing(false);
          setShowModal(true);
          stopRaceAmbient();
        }
      }, duck.speed * 1000);
      timersRef.current.push(t);
    });
  };

  const isActive = racing || countdown !== null;

  return (
    <>
      {showModal && winner && (
        <WinnerModal
          title={winner}
          subtitle="Duck Race Champion!"
          emoji="🦆"
          onClose={() => setShowModal(false)}
          actionLabel={`Remove "${winner}" from race`}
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
          <h1 className="text-4xl font-extrabold text-teal-700 mb-1">🦆 Duck Race</h1>
          <p className="text-slate-600">Add your ducks and race them to the finish!</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Controls */}
          <div className="bg-white rounded-3xl border-2 border-teal-100 shadow-sm p-5">
            <h2 className="font-extrabold text-slate-700 mb-3 text-sm">Racers ({names.length}/8)</h2>

            <div className="flex gap-1.5 mb-3">
              <input value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addName()}
                placeholder="Duck name…"
                disabled={isActive}
                className="flex-1 px-3 py-2 rounded-xl border border-sky-200 focus:outline-none focus:ring-2 focus:ring-teal-300 text-sm bg-sky-50 disabled:opacity-50 min-w-0" />
              <button onClick={addName} disabled={isActive || names.length >= 8}
                className="px-3 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold text-sm transition-colors disabled:opacity-50 shrink-0">
                +
              </button>
            </div>

            <ul className="space-y-1 mb-4 max-h-52 overflow-y-auto">
              {names.map((n, i) => (
                <li key={i} className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs"
                  style={{ background: LANE_COLORS[i % LANE_COLORS.length] }}>
                  <span className="font-bold text-slate-700 flex-1 truncate">{n}</span>
                  <button onClick={() => removeName(i)} disabled={isActive}
                    className="text-slate-500 hover:text-red-500 disabled:opacity-30 font-bold">✕</button>
                </li>
              ))}
            </ul>

            {names.length < 2 && (
              <p className="text-xs text-amber-600 bg-amber-50 rounded-xl px-2.5 py-1.5 mb-3">
                ⚠️ Need at least 2 ducks.
              </p>
            )}

            <button
              onClick={isActive ? clearAll : startRace}
              disabled={names.length < 2 && !isActive}
              className={`w-full py-2.5 rounded-2xl font-bold text-white text-sm shadow-sm transition-all disabled:opacity-50 hover:-translate-y-0.5 ${
                isActive ? 'bg-red-400 hover:bg-red-500' : 'bg-teal-500 hover:bg-teal-600'
              }`}>
              {countdown !== null ? `🚦 ${countdown}…` : isActive ? '🛑 Stop' : '🏁 Start Race!'}
            </button>

          </div>

          {/* Race track — 4 columns wide */}
          <div className="lg:col-span-4 bg-white rounded-3xl border-2 border-sky-100 shadow-sm p-5 relative">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-extrabold text-slate-700">
                {countdown !== null
                  ? '🚦 Get ready…'
                  : racing
                  ? '🏃 Racing!'
                  : winner
                  ? `🏆 ${winner} wins!`
                  : 'Race Track'}
              </h2>
              {/* Finish line header */}
              <div className="flex items-center gap-1 text-xs text-slate-400 font-semibold">
                🏁 Finish
              </div>
            </div>

            {/* Lanes */}
            <div className="space-y-2.5">
              {(ducks.length > 0 ? ducks : names.map((n, i) => ({
                id: String(i), name: n, speed: 0, finished: false, finishOrder: 0,
              }))).map((duck, i) => (
                <div key={duck.id} className="flex items-center gap-3">
                  {/* Name label */}
                  <div className="w-32 shrink-0 text-base font-bold text-slate-700 truncate text-right pr-2">
                    {duck.name}
                  </div>

                  {/* Track */}
                  <div className="flex-1 relative rounded-2xl overflow-hidden"
                    style={{ height: '80px', background: LANE_COLORS[i % LANE_COLORS.length] }}>

                    {/* Lane stripe */}
                    <div className="absolute inset-y-0 left-0 w-1 rounded-l-2xl"
                      style={{ background: LANE_DARK[i % LANE_DARK.length] }} />

                    {/* Water ripples (racing) */}
                    {racing && !duck.finished && (
                      <>
                        <div className="water-ripple" style={{ left: '25%', top: '50%', animationDelay: '0s' }} />
                        <div className="water-ripple" style={{ left: '50%', top: '55%', animationDelay: '0.4s' }} />
                      </>
                    )}

                    {/* Finish line */}
                    <div className="absolute right-0 top-0 bottom-0 w-6 flex flex-col overflow-hidden rounded-r-2xl">
                      {[...Array(7)].map((_, k) => (
                        <div key={k} className={`flex-1 ${k % 2 === 0 ? 'bg-black/20' : 'bg-white/50'}`} />
                      ))}
                    </div>

                    {/* Duck */}
                    {(racing || countdown !== null || duck.finished) ? (
                      <img
                        src="/assets/duck.gif"
                        alt="duck"
                        className="duck-racer"
                        style={{
                          height: '64px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          imageRendering: 'auto',
                          animationDuration: `${duck.speed}s, 0s`,
                          animationPlayState: countdown !== null ? 'paused, paused' : 'running, running',
                        }}
                      />
                    ) : (
                      /* Idle duck at start */
                      <img
                        src="/assets/duck.gif"
                        alt="duck"
                        style={{
                          position: 'absolute', left: '8px', top: '50%',
                          transform: 'translateY(-50%)',
                          height: '64px',
                        }}
                      />
                    )}

                    {/* Finish badge */}
                    {duck.finished && (
                      <div className="absolute right-8 top-1/2 -translate-y-1/2 z-10">
                        <span className="text-xl">
                          {duck.finishOrder === 1 ? '🥇' : duck.finishOrder === 2 ? '🥈' : duck.finishOrder === 3 ? '🥉' : `#${duck.finishOrder}`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Countdown overlay — centered popup over the track */}
            {countdown !== null && (
              <div className="absolute inset-0 flex items-center justify-center z-20 bg-white/70 backdrop-blur-sm rounded-3xl">
                <span className="text-9xl font-extrabold text-teal-600 drop-shadow-lg animate-winner-pop" key={countdown}>
                  {countdown}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
