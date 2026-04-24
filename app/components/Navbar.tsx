'use client';
import { type ReactNode, useState } from 'react';
import Link from 'next/link';

const icon = (src: string, alt: string) => (
  <img src={src} alt={alt} style={{ height: '1.1em', display: 'inline', verticalAlign: 'middle', marginRight: '0.3em' }} />
);

const GAMES: { label: ReactNode; href: string }[] = [
  { label: <>{icon('/assets/spinning-wheel.gif', 'wheel')}Spin Wheel</>,  href: '/spin-wheel' },
  { label: <>{icon('/assets/dice.gif',           'dice')}Dice Roll</>,    href: '/dice-roll'  },
  { label: <>{icon('/assets/coin.gif',           'coin')}Coin Flip</>,    href: '/coin-flip'  },
  { label: <>{icon('/assets/duck-race.gif',      'duck')}Duck Race</>,    href: '/duck-race'  },
  { label: <>{icon('/assets/cards.gif',          'cards')}Card Draw</>,   href: '/card-draw'  },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-sky-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-extrabold text-xl text-sky-600 shrink-0">
          🍀 <span>Fortune</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden lg:flex items-center gap-0.5 flex-1 justify-center">
          {GAMES.map(g => (
            <Link key={g.href} href={g.href}
              className="px-3 py-1.5 rounded-full text-sm font-medium text-slate-600 hover:bg-sky-100 hover:text-sky-700 transition-colors">
              {g.label}
            </Link>
          ))}
        </div>

        {/* Hamburger */}
        <button onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-sky-100 transition-colors">
          {open ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden px-4 pb-3 grid grid-cols-2 gap-1 border-t border-sky-50 bg-white/90">
          {GAMES.map(g => (
            <Link key={g.href} href={g.href} onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-sky-100 hover:text-sky-700 transition-colors">
              {g.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
