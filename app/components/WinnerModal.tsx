'use client';
import { useEffect } from 'react';
import { playWinnerFanfare } from '../lib/sounds';

const CONFETTI = ['🎉', '🎊', '✨', '⭐', '🌟', '💫', '🎈', '🎁', '🎀', '🎆'];

interface Props {
  title: string;
  subtitle?: string;
  emoji?: string;
  onClose: () => void;
  /** Optional destructive action shown as a secondary button */
  actionLabel?: string;
  onAction?: () => void;
}

export default function WinnerModal({ title, subtitle, emoji = '🏆', onClose, actionLabel, onAction }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  useEffect(() => { playWinnerFanfare(); }, []);

  const handleAction = () => {
    onAction?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-3xl p-8 shadow-2xl max-w-xs w-full text-center animate-modal-in overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Falling confetti */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
          {CONFETTI.map((e, i) => (
            <span key={i} className="absolute text-xl select-none"
              style={{
                left: `${5 + i * 9}%`, top: '-24px',
                animationName: 'confetti-fall',
                animationDuration: `${1 + i * 0.12}s`,
                animationDelay: `${i * 0.08}s`,
                animationFillMode: 'forwards',
                animationTimingFunction: 'ease-in',
              }}>
              {e}
            </span>
          ))}
        </div>

        <div className="text-6xl mb-3">{emoji}</div>
        {subtitle && (
          <p className="text-xs font-bold text-sky-400 uppercase tracking-widest mb-1">{subtitle}</p>
        )}
        <h2 className="text-2xl font-extrabold text-slate-800 mb-5 leading-snug break-words">{title}</h2>

        <button onClick={onClose}
          className="w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-base shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5">
          Play Again! 🎲
        </button>

        {actionLabel && onAction && (
          <button onClick={handleAction}
            className="mt-2 w-full py-2.5 rounded-2xl bg-red-50 hover:bg-red-100 text-red-500 font-semibold text-sm border border-red-200 transition-colors">
            {actionLabel}
          </button>
        )}

        <button onClick={onClose}
          className="mt-2 w-full py-2 rounded-2xl text-slate-400 hover:text-slate-600 text-sm transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}
