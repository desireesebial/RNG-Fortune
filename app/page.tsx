'use client';
import { useRouter } from 'next/navigation';
import { playMenuSelect } from './lib/sounds';

const GAMES = [
  {
    gif: '/assets/spinning-wheel.gif',
    label: 'Spin the Wheel', href: '/spin-wheel',
    bg: 'bg-orange-50', border: 'border-orange-200',
    hover: 'hover:bg-orange-100', animClass: 'animate-float-1',
  },
  {
    gif: '/assets/dice.gif',
    label: 'Dice Roll', href: '/dice-roll',
    bg: 'bg-purple-50', border: 'border-purple-200',
    hover: 'hover:bg-purple-100', animClass: 'animate-float-2',
  },
  {
    gif: '/assets/coin.gif',
    label: 'Coin Flip', href: '/coin-flip',
    bg: 'bg-yellow-50', border: 'border-yellow-200',
    hover: 'hover:bg-yellow-100', animClass: 'animate-float-3',
  },
  {
    gif: '/assets/duck-race.gif',
    label: 'Duck Race', href: '/duck-race',
    bg: 'bg-teal-50', border: 'border-teal-200',
    hover: 'hover:bg-teal-100', animClass: 'animate-float-4',
  },
  {
    gif: '/assets/cards.gif',
    label: 'Card Draw', href: '/card-draw',
    bg: 'bg-sky-50', border: 'border-sky-200',
    hover: 'hover:bg-sky-100', animClass: 'animate-float-5',
  },
];

export default function Home() {
  const router = useRouter();

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">

      {/* Hero */}
      <div className="text-center mb-8">
        <div className="text-7xl mb-4 inline-block animate-float">🍀</div>
        <h1 className="text-5xl sm:text-6xl font-extrabold text-sky-700 mb-3 tracking-tight">
          Fortune
        </h1>
        <p className="text-lg text-slate-600 max-w-md mx-auto leading-relaxed">
          Try your luck - See your Fortune ~!
        </p>
      </div>

      {/* Game cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {GAMES.map((g) => (
          <button
            key={g.href}
            onClick={() => { playMenuSelect(); router.push(g.href); }}
            className={`flex flex-col items-center text-center ${g.bg} ${g.border} ${g.hover} border-2 rounded-3xl p-5 shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-2 cursor-pointer w-full`}
          >
            <div className="flex items-center justify-center mb-3 h-20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={g.gif}
                alt={g.label}
                className={`h-16 w-16 object-contain ${g.animClass}`}
                style={{ imageRendering: 'auto' }}
              />
            </div>
            <h2 className="text-sm font-extrabold text-slate-700 leading-tight">{g.label}</h2>
          </button>
        ))}
      </div>

      {/* Social links */}
      <div className="flex flex-col items-center mt-10 gap-3">
        <p className="text-sm font-bold text-slate-500 tracking-widest uppercase">any support is appreciated ♥</p>
        <div className="flex flex-wrap justify-center gap-4">
          <a
            href="https://discord.gg/6EkW6ZAj7s"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Discord"
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-100 border-2 border-indigo-200 text-indigo-700 font-bold text-sm hover:bg-indigo-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
            Discord
          </a>
          <a
            href="https://www.twitch.tv/faereelunarae"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Twitch"
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-purple-100 border-2 border-purple-200 text-purple-700 font-bold text-sm hover:bg-purple-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/>
            </svg>
            Twitch
          </a>
          <a
            href="https://ko-fi.com/faeree"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ko-fi"
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-cyan-100 border-2 border-cyan-200 text-cyan-700 font-bold text-sm hover:bg-cyan-200 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.782 3.468-.963 1.904.82 1.832 3.011.723 4.311zm6.173.478c-.928.116-1.682.028-1.682.028V7.284h1.77s1.971.551 1.971 2.638c0 1.913-.985 2.667-2.059 3.015z"/>
            </svg>
            Ko-fi
          </a>
        </div>
      </div>

    </div>
  );
}
