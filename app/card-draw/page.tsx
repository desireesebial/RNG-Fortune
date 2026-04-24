'use client';
import { useState, useCallback } from 'react';
import Link from 'next/link';
import WinnerModal from '../components/WinnerModal';
import { playCardShuffle, playCardFlip } from '../lib/sounds';

interface Card { id: string; content: string; }

function shuffle(arr: Card[]): Card[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Deck visual ────────────────────────────────────────────────────────────────
function DeckStack({ count, fanning }: { count: number; fanning: boolean }) {
  const visible = Math.min(6, count);
  return (
    <div className="relative w-28 h-40 mx-auto" style={{ cursor: count > 0 ? 'pointer' : 'default' }}>
      {count === 0 ? (
        <div className="absolute inset-0 rounded-2xl border-2 border-dashed border-sky-200 flex flex-col items-center justify-center text-slate-400">
          <div className="text-3xl mb-1">📭</div>
          <div className="text-xs">Empty</div>
        </div>
      ) : (
        [...Array(visible)].map((_, i) => {
          const rev   = visible - 1 - i;
          const angle = fanning ? (i - (visible - 1) / 2) * 16 : 0;
          const tx    = fanning ? (i - (visible - 1) / 2) * 22 : 0;
          const ty    = fanning ? 0 : -rev * 2;
          return (
            <div key={i}
              style={{
                position: 'absolute', inset: 0,
                borderRadius: '14px',
                background: i === visible - 1
                  ? 'linear-gradient(135deg, #bae6fd 0%, #7dd3fc 50%, #38bdf8 100%)'
                  : `hsl(${200 + i * 4} 80% ${78 - i * 3}%)`,
                border: '2px solid rgba(255,255,255,0.6)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                transform: `rotate(${angle}deg) translate(${tx}px, ${ty}px)`,
                transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
                zIndex: i,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
              {i === visible - 1 && (
                <span className="text-3xl opacity-30 select-none">🃏</span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

// ── Drawn card (flips) ─────────────────────────────────────────────────────────
function DrawnCardFlip({ card, flipped }: { card: Card | null; flipped: boolean }) {
  if (!card) return null;
  return (
    <div style={{ perspective: '800px' }} className="mx-auto w-28 h-40">
      <div style={{
        width: '100%', height: '100%',
        position: 'relative', transformStyle: 'preserve-3d',
        transition: 'transform 0.55s ease',
        transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
      }}>
        {/* Back */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '14px',
          background: 'linear-gradient(135deg, #bae6fd, #7dd3fc, #38bdf8)',
          backfaceVisibility: 'hidden',
          border: '2px solid rgba(255,255,255,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span className="text-3xl opacity-30">🃏</span>
        </div>
        {/* Front */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '14px',
          background: 'white',
          border: '2px solid #bae6fd',
          backfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '10px', textAlign: 'center',
          boxShadow: '0 4px 16px rgba(14,165,233,0.15)',
          overflow: 'hidden',
        }}>
          <span style={{
            fontWeight: 800,
            color: '#334155',
            lineHeight: 1.3,
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            fontSize: card.content.length > 60 ? '0.55rem' : card.content.length > 40 ? '0.65rem' : card.content.length > 20 ? '0.75rem' : '0.875rem',
          }}>
            {card.content}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function CardDraw() {
  const [inputVal,      setInputVal]      = useState('');
  const [allCards,      setAllCards]      = useState<Card[]>([]);
  const [deck,          setDeck]          = useState<Card[]>([]);
  const [drawn,         setDrawn]         = useState<Card[]>([]);
  const [lastCard,      setLastCard]      = useState<Card | null>(null);
  const [flipped,       setFlipped]       = useState(false);
  const [fanning,       setFanning]       = useState(false);
  const [showModal,     setShowModal]     = useState(false);
  const [drawing,       setDrawing]       = useState(false);
  const [deckReady,     setDeckReady]     = useState(false);
  const [hideCardNames, setHideCardNames] = useState(false);

  const addCard = () => {
    const v = inputVal.trim();
    if (!v || allCards.length >= 30) return;
    const card: Card = { id: `${Date.now()}-${Math.random()}`, content: v };
    setAllCards(p => [...p, card]);
    setInputVal('');
    setDeckReady(false);
  };

  const removeCard = (id: string) => {
    setAllCards(p => p.filter(c => c.id !== id));
    setDeckReady(false);
  };

  const doShuffle = useCallback(async () => {
    if (allCards.length === 0) return;
    playCardShuffle();
    setFanning(true);
    await new Promise(r => setTimeout(r, 420));
    setFanning(false);
    const shuffled = shuffle(allCards);
    setDeck(shuffled);
    setDrawn([]);
    setLastCard(null);
    setFlipped(false);
    setDeckReady(true);
  }, [allCards]);

  const drawCard = useCallback(() => {
    if (drawing || deck.length === 0 || !deckReady) return;
    setDrawing(true);
    setFlipped(false);
    const [card, ...rest] = deck;
    setLastCard(card);
    setDeck(rest);
    setDrawn(p => [card, ...p]);
    setTimeout(() => {
      playCardFlip();
      setFlipped(true);
      setDrawing(false);
      // Show modal after flip
      setTimeout(() => setShowModal(true), 500);
    }, 180);
  }, [drawing, deck, deckReady]);

  return (
    <>
      {showModal && lastCard && (
        <WinnerModal
          title={lastCard.content.length > 60 ? lastCard.content.slice(0, 57) + '…' : lastCard.content}
          subtitle="Card Drawn"
          emoji="🃏"
          onClose={() => setShowModal(false)}
          actionLabel="Remove this card from deck"
          onAction={() => {
            setAllCards(p => p.filter(c => c.id !== lastCard.id));
            setDeck(p => p.filter(c => c.id !== lastCard.id));
          }}
        />
      )}

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-4">
          <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-100 border-2 border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md">
            ← Back
          </Link>
        </div>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-sky-700 mb-1">🃏 Card Draw</h1>
          <p className="text-slate-600">Build your deck, shuffle, and draw your fate!</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card builder */}
          <div className="bg-white rounded-3xl border-2 border-sky-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-extrabold text-slate-700">Your Cards</h2>
              {allCards.length > 0 && (
                <button
                  onClick={() => setHideCardNames(v => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                    hideCardNames
                      ? 'bg-sky-500 border-sky-500 text-white shadow-sm'
                      : 'bg-sky-50 border-sky-200 text-sky-500 hover:bg-sky-100'
                  }`}
                >
                  {hideCardNames ? '👁️ Reveal' : '🙈 Hide'}
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mb-4">{allCards.length}/30 cards added</p>

            <div className="flex gap-2 mb-3">
              <input value={inputVal} onChange={e => setInputVal(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCard()}
                placeholder="Type a card…"
                className="flex-1 px-3 py-2 rounded-xl border border-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-300 text-sm bg-sky-50" />
              <button onClick={addCard} disabled={allCards.length >= 30}
                className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm transition-colors disabled:opacity-50">
                +
              </button>
            </div>

            {allCards.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-4">Add some cards to get started!</p>
            ) : (
              <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1 mb-4">
                {allCards.map(c => (
                  <li key={c.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-50 border border-sky-100 text-sm">
                    <span
                      className="font-medium text-slate-700 truncate flex-1 transition-all duration-300 select-none"
                      style={hideCardNames ? { filter: 'blur(6px)', pointerEvents: 'none' } : undefined}
                    >
                      {c.content}
                    </span>
                    <button onClick={() => removeCard(c.id)}
                      className="text-slate-400 hover:text-red-400 text-xs font-bold shrink-0">✕</button>
                  </li>
                ))}
              </ul>
            )}

            <button onClick={doShuffle} disabled={allCards.length === 0}
              className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-sm shadow-sm transition-all hover:-translate-y-0.5">
              🔀 Shuffle Deck
            </button>

          </div>

          {/* Draw area */}
          <div className="lg:col-span-2 flex flex-col gap-5">
            <div className="bg-white rounded-3xl border-2 border-sky-100 shadow-sm p-6">
              <div className="grid grid-cols-2 gap-6 items-center">
                {/* Deck */}
                <div className="flex flex-col items-center gap-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                    {deckReady ? `Deck — ${deck.length} left` : 'Deck'}
                  </p>
                  <div onClick={deckReady && deck.length > 0 ? drawCard : undefined}>
                    <DeckStack count={deck.length} fanning={fanning} />
                  </div>
                  {deckReady && deck.length > 0 && (
                    <p className="text-xs text-slate-400">Click deck or button to draw</p>
                  )}
                </div>

                {/* Last drawn */}
                <div className="flex flex-col items-center gap-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                    {lastCard ? 'Drawn Card' : 'Draw a card!'}
                  </p>
                  {lastCard
                    ? <DrawnCardFlip card={lastCard} flipped={flipped} />
                    : (
                      <div className="w-28 h-40 rounded-2xl border-2 border-dashed border-sky-200 flex items-center justify-center text-slate-300">
                        <span className="text-4xl">?</span>
                      </div>
                    )
                  }
                </div>
              </div>

              <div className="flex gap-2 mt-5">
                <button onClick={drawCard}
                  disabled={!deckReady || deck.length === 0 || drawing}
                  className="flex-1 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-sm shadow-sm transition-all hover:-translate-y-0.5">
                  {deck.length === 0 && deckReady ? '📭 Deck empty' : drawing ? 'Drawing…' : '🃏 Draw Card'}
                </button>
                {deckReady && (
                  <button onClick={doShuffle}
                    className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm transition-colors">
                    🔀
                  </button>
                )}
              </div>

              {!deckReady && allCards.length > 0 && (
                <p className="mt-3 text-center text-xs text-amber-600 bg-amber-50 rounded-xl px-3 py-2">
                  👆 Hit "Shuffle Deck" first to start drawing!
                </p>
              )}
            </div>

            {/* Drawn cards history */}
            {drawn.length > 0 && (
              <div className="bg-white rounded-3xl border-2 border-sky-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-extrabold text-slate-700 text-sm">Drawn Cards ({drawn.length})</h3>
                  <button onClick={() => setDrawn([])}
                    className="text-xs text-slate-400 hover:text-red-400 transition-colors">Clear</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {drawn.map((c, i) => (
                    <div key={c.id}
                      className={`px-3 py-1.5 rounded-xl text-sm font-semibold border ${
                        i === 0 ? 'bg-sky-100 border-sky-300 text-sky-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                      } animate-card-deal`}>
                      {c.content}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
