import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import Navbar from './components/Navbar';
import MusicPlayer from './components/MusicPlayer';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: 'Fortune – Mini Games',
  description: 'Spin the wheel, roll dice, flip coins, race ducks, draw cards!',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-screen font-sans flex flex-col" style={{ background: '#dbeafe' }}>
          <Navbar />
          <main className="flex-1">{children}</main>
          <MusicPlayer />
          <footer className="text-center py-5 text-sm text-slate-400 border-t border-sky-100 bg-white/40">
            Made with <span className="text-pink-400">♥</span> by{' '}
            <span className="font-semibold text-slate-500">Faeree Lunarae</span>
          </footer>
      </body>
    </html>
  );
}
