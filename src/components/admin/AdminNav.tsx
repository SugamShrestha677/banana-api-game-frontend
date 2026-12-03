'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminNav() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function handleLogout() {
    setOpen(false);
    await logout();
    router.replace('/login');
  }

  if (!user) return null;
  const initial = user.username?.[0]?.toUpperCase() ?? '?';

  return (
    <header className="sticky top-0 z-40 border-b-2 border-amber-900/20 bg-amber-50/95 backdrop-blur-xl shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/admin/users" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-900/30 bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-500 text-lg shadow-sm transition-transform duration-300 group-hover:rotate-12">
              🍌
            </span>
            <div className="leading-tight">
              <p className="text-sm font-black tracking-tight text-amber-950">
                Banana Admin
              </p>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-purple-800">
                👑 Control Panel
              </p>
            </div>
          </Link>

          {/* Quick links for Admin */}
          <nav className="hidden items-center gap-2 sm:flex">
            <Link
              href="/admin/users"
              className="flex items-center gap-1.5 rounded-xl border border-purple-900/20 bg-purple-100/80 px-3 py-1.5 text-xs font-black uppercase text-purple-950 shadow-sm transition hover:bg-purple-200"
            >
              <span>👥</span> Users
            </Link>
            <Link
              href="/play"
              className="flex items-center gap-1.5 rounded-xl border border-amber-900/20 bg-amber-200/60 px-3 py-1.5 text-xs font-black uppercase text-amber-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
            >
              <span>🎮</span> Back to Game
            </Link>
            <Link
              href="/leaderboard"
              className="flex items-center gap-1.5 rounded-xl border border-amber-900/20 bg-amber-200/60 px-3 py-1.5 text-xs font-black uppercase text-amber-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
            >
              <span>🏆</span> Leaderboard
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/play"
            className="sm:hidden flex items-center gap-1 rounded-xl border border-amber-900/20 bg-amber-200/80 px-2.5 py-1 text-xs font-black text-amber-950"
          >
            <span>🎮</span> Game
          </Link>

          <div ref={ref} className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={open}
              className="flex items-center gap-2 rounded-2xl border-2 border-amber-900/30 bg-white px-2 py-1 pr-3 text-sm font-semibold text-amber-950 transition hover:bg-amber-100/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/50 cursor-pointer active:scale-95"
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  className="h-7 w-7 rounded-xl object-cover border border-amber-900/30 shadow-inner"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-purple-700 text-xs font-black text-white shadow-inner">
                  {initial}
                </span>
              )}
              <span className="hidden max-w-[120px] truncate sm:inline text-xs font-black text-amber-950">
                👑 {user.username}
              </span>
              <svg
                className={`h-3.5 w-3.5 text-amber-900/70 transition-transform ${open ? 'rotate-180' : ''}`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.06l3.71-3.83a.75.75 0 1 1 1.08 1.04l-4.25 4.39a.75.75 0 0 1-1.08 0L5.21 8.27a.75.75 0 0 1 .02-1.06z" clipRule="evenodd" />
              </svg>
            </button>

            {open && (
              <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border-2 border-amber-900/30 bg-amber-50 shadow-2xl backdrop-blur-xl">
                <div className="border-b-2 border-amber-900/15 bg-amber-200/60 px-4 py-3">
                  <p className="truncate text-sm font-black text-amber-950">👑 {user.username}</p>
                  <p className="mt-0.5 truncate text-[11px] font-bold text-amber-900/70">{user.email}</p>
                </div>
                <div className="p-1.5 space-y-1">
                  <Link
                    href="/play"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-200/80"
                  >
                    <span aria-hidden="true">🎮</span> Back to Game
                  </Link>
                  <Link
                    href="/profile"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-200/80"
                  >
                    <span aria-hidden="true">📜</span> Scout Passport
                  </Link>
                  <Link
                    href="/leaderboard"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-200/80"
                  >
                    <span aria-hidden="true">🏆</span> Leaderboard
                  </Link>
                </div>
                <div className="border-t-2 border-amber-900/15 p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                  >
                    <span aria-hidden="true">↪</span> Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}