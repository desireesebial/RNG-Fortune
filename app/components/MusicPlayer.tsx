'use client';
import { useState, useRef, useEffect } from 'react';

export default function MusicPlayer() {
  const [playing, setPlaying] = useState(false);
  const [ready,   setReady]   = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = 0.22;
    const onReady = () => setReady(true);
    el.addEventListener('canplaythrough', onReady);
    return () => el.removeEventListener('canplaythrough', onReady);
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play();
      setPlaying(true);
    }
  };

  return (
    <>
      <audio ref={audioRef} src="/assets/bgm.mp3" loop preload="auto" />

      <button
        onClick={toggle}
        aria-label={playing ? 'Pause music' : 'Play music'}
        className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full shadow-lg border-2 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl ${
          playing
            ? 'bg-sky-500 border-sky-400 text-white'
            : 'bg-white/90 border-sky-200 text-sky-500 hover:bg-sky-50 backdrop-blur-sm'
        }`}
      >
        {/* Animated bars when playing, static note when paused */}
        <span className="flex items-end gap-[3px] h-4">
          {playing ? (
            <>
              <span className="w-[3px] rounded-full bg-white animate-music-bar-1" style={{ height: '60%' }} />
              <span className="w-[3px] rounded-full bg-white animate-music-bar-2" style={{ height: '100%' }} />
              <span className="w-[3px] rounded-full bg-white animate-music-bar-3" style={{ height: '40%' }} />
              <span className="w-[3px] rounded-full bg-white animate-music-bar-1" style={{ height: '80%' }} />
            </>
          ) : (
            <span className="text-base leading-none">♪</span>
          )}
        </span>
        {playing ? 'Playing' : 'Music'}
      </button>
    </>
  );
}
