'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import GameNav from '../../components/game/GameNav';
import JungleBackground from '../../components/game/JungleBackground';

// ─── Types ──────────────────────────────────────────────
type Difficulty = 'easy' | 'medium' | 'hard';
type DifficultyFilter = 'all' | Difficulty;

type Entry = {
  id: string;
  username: string;
  avatarUrl: string | null;
  highScore: number;
  rank: number | string;
};

type CurrentUser = {
  rank: number | string;
  username: string;
  highScore: number;
  avatarUrl?: string | null;
};

type ApiResponse = {
  entries: Entry[];
  currentUser: CurrentUser | null;
  total: number;
  difficulty: Difficulty | null;
};

// ─── Constants ──────────────────────────────────────────
const PAGE_SIZE = 20;
const MEDALS = ['🥇', '🥈', '🥉'];

const DIFFICULTY_TABS: {
  value: DifficultyFilter;
  label: string;
  emoji: string;
  accent: string;
}[] = [
  { value: 'all', label: 'All Modes', emoji: '🏆', accent: 'from-slate-300 to-slate-400' },
  { value: 'easy', label: 'Easy', emoji: '🍦', accent: 'from-emerald-400 to-green-500' },
  { value: 'medium', label: 'Medium', emoji: '🔥', accent: 'from-amber-400 to-orange-500' },
  { value: 'hard', label: 'Hard', emoji: '💀', accent: 'from-rose-500 to-red-600' },
];

const PODIUM_STYLES = [
  { // #1
    ring: 'ring-amber-400',
    bg: 'from-amber-300 to-yellow-500',
    text: 'text-amber-950',
    glow: 'shadow-amber-500/40',
    avatarSize: 'h-20 w-20 text-2xl',
    border: 'border-amber-300',
  },
  { // #2
    ring: 'ring-slate-300',
    bg: 'from-slate-200 to-slate-400',
    text: 'text-slate-900',
    glow: 'shadow-slate-400/30',
    avatarSize: 'h-16 w-16 text-xl',
    border: 'border-white/60',
  },
  { // #3
    ring: 'ring-orange-300',
    bg: 'from-orange-200 to-amber-400',
    text: 'text-amber-950',
    glow: 'shadow-orange-400/30',
    avatarSize: 'h-14 w-14 text-lg',
    border: 'border-white/60',
  },
];

const FLOATING_BANANAS = [
  { left: '5%', top: '10%', size: 'text-5xl', delay: '0s', duration: '9s', opacity: 'opacity-25' },
  { left: '88%', top: '15%', size: 'text-6xl', delay: '1.5s', duration: '11s', opacity: 'opacity-20' },
  { left: '12%', top: '80%', size: 'text-5xl', delay: '0.8s', duration: '10s', opacity: 'opacity-20' },
  { left: '82%', top: '78%', size: 'text-4xl', delay: '2.2s', duration: '8s', opacity: 'opacity-25' },
];

// ─── Page ───────────────────────────────────────────────
export default function LeaderboardPage() {
  const { user, loading: authLoading } = useAuth();

  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchPage = useCallback(
    async (offset: number, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        if (difficulty !== 'all') params.set('difficulty', difficulty);

        const res: ApiResponse = await apiRequest(`/leaderboard?${params.toString()}`);

        const normalized = res.entries.map((e) => ({ ...e, rank: Number(e.rank) }));

        if (append) setEntries((prev) => [...prev, ...normalized]);
        else setEntries(normalized);

        setCurrentUser(
          res.currentUser
            ? { ...res.currentUser, rank: Number(res.currentUser.rank) }
            : null
        );
        setTotal(res.total);
      } catch (err) {
        setError((err as Error).message || 'Could not load the leaderboard.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [difficulty]
  );

  // Re-fetch whenever difficulty changes (after auth bootstrap)
  useEffect(() => {
    if (authLoading) return;
    fetchPage(0);
  }, [authLoading, fetchPage]);

  const handleRefresh = () => fetchPage(0);
  const handleLoadMore = () => fetchPage(entries.length, true);

  const hasMore = entries.length < total;
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const userInVisibleList =
    !!user && entries.some((e) => e.username === user.username);

  const activeTab = DIFFICULTY_TABS.find((t) => t.value === difficulty)!;
  const subtitle =
    difficulty === 'all'
      ? total > 0
        ? `${total.toLocaleString()} ${total === 1 ? 'scout' : 'scouts'} across all jungle trails`
        : 'Be the first scout to conquer the trails!'
      : total > 0
      ? `${total.toLocaleString()} ${total === 1 ? 'scout' : 'scouts'} on ${activeTab.label}`
      : `No ${activeTab.label} scouts yet!`;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden text-slate-900 selection:bg-amber-400 selection:text-amber-950">
      {/* ── Cartoon Animated Jungle Background Layer ── */}
      <JungleBackground />

      <GameNav />

      <main className="relative z-10 mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* ─── Hero Wooden Billboard ─────────────────────────────── */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-900/40 bg-amber-200/90 px-4 py-1.5 text-xs font-black tracking-widest text-amber-950 uppercase shadow-md backdrop-blur-md">
            <span>🌴</span>
            <span>JUNGLE TEMPLE OF CHAMPIONS</span>
            <span>🏆</span>
          </div>

          <h1 className="mt-3 text-4xl font-black tracking-tight text-amber-950 drop-shadow-[0_2px_4px_rgba(255,255,255,0.8)] sm:text-5xl font-comic">
            EXPEDITION <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-yellow-600 bg-clip-text text-transparent">HALL OF FAME</span>
          </h1>
          <p className="mt-2 text-sm font-bold text-amber-950/80">{subtitle}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-900/30 bg-amber-100/90 px-4 py-2 text-xs font-black text-amber-950 shadow-md backdrop-blur-sm transition hover:bg-amber-200 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <svg
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" strokeLinecap="round" />
                <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Refresh Scores
            </button>
            <Link
              href="/play"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 px-5 py-2 text-xs font-black text-amber-950 shadow-md transition hover:brightness-110 active:scale-95 cursor-pointer"
            >
              <span>🌴</span> Play Trails →
            </Link>
          </div>
        </div>

        {/* ─── Difficulty tabs (Chunky Wooden Trail Selectors) ─────────────────── */}
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {DIFFICULTY_TABS.map((tab) => {
            const active = difficulty === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => setDifficulty(tab.value)}
                disabled={loading}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-black uppercase tracking-wider shadow-md transition-all active:scale-95 cursor-pointer ${
                  active
                    ? 'bg-amber-900 text-amber-100 border-2 border-amber-950 scale-105 shadow-lg'
                    : 'bg-amber-100/90 text-amber-950 border-2 border-amber-900/25 hover:bg-amber-200'
                } disabled:opacity-60`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ─── Current User Card (with Avatar!) ─── */}
        {!authLoading && user && currentUser && !userInVisibleList && (
          <CurrentUserCard
            currentUser={currentUser}
            userAvatar={user.avatarUrl}
            difficulty={difficulty}
          />
        )}

        {error && <ErrorBanner message={error} onRetry={handleRefresh} />}

        {loading && <LoadingSkeleton />}

        {!loading && !error && (
          <>
            {entries.length === 0 ? (
              <EmptyState difficulty={difficulty} />
            ) : (
              <>
                {top3.length > 0 && (
                  <Podium top3={top3} currentUsername={user?.username} />
                )}

                {rest.length > 0 && (
                  <div className="mt-6 overflow-hidden rounded-3xl border-3 border-amber-950/70 bg-amber-50/95 shadow-2xl backdrop-blur-xl">
                    <div className="divide-y-2 divide-amber-900/15">
                      {rest.map((entry) => (
                        <RankRow
                          key={entry.id}
                          entry={entry}
                          isCurrentUser={entry.username === user?.username}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {hasMore && (
                  <div className="mt-6 text-center">
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-900/30 bg-amber-200/90 px-6 py-3 text-sm font-black text-amber-950 shadow-lg shadow-amber-950/10 backdrop-blur-sm transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                      {loadingMore ? (
                        <>
                          <svg
                            className="h-4 w-4 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <circle cx="12" cy="12" r="9" className="opacity-25" />
                            <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
                          </svg>
                          Loading Scouts…
                        </>
                      ) : (
                        <>Load more scouts ({total - entries.length} left)</>
                      )}
                    </button>
                  </div>
                )}

                <p className="mt-10 text-center text-xs font-black text-amber-900/70">
                  {difficulty === 'all'
                    ? '🌴 Overall best across all jungle trails — Powered by the Banana API 🍌'
                    : `🌴 ${activeTab.label} mode leaderboard — Powered by the Banana API 🍌`}
                </p>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

// ─── Podium (top 3) — fixed mobile order ────────────────
function Podium({
  top3,
  currentUsername,
}: {
  top3: Entry[];
  currentUsername?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
      {top3.map((entry, idx) => {
        const place = idx + 1;
        // Mobile: 1 → 2 → 3 (natural stacking)
        // Desktop: 2 → 1 → 3 (classic podium with 1st centred)
        const orderClass =
          place === 1 ? 'sm:order-2' : place === 2 ? 'sm:order-1' : 'sm:order-3';
        const liftClass = place === 1 ? 'sm:-translate-y-2' : '';
        return (
          <div key={entry.id} className={`${orderClass} ${liftClass}`}>
            <PodiumCard
              entry={entry}
              place={place}
              isCurrentUser={entry.username === currentUsername}
            />
          </div>
        );
      })}
    </div>
  );
}

function PodiumCard({
  entry,
  place,
  isCurrentUser,
}: {
  entry: Entry;
  place: number;
  isCurrentUser: boolean;
}) {
  const s = PODIUM_STYLES[place - 1];
  const initial = entry.username[0]?.toUpperCase() ?? '?';
  const isChampion = place === 1;

  return (
    <div
      className={`relative flex flex-col items-center rounded-3xl border-3 ${s.border} bg-amber-50/95 p-5 backdrop-blur-xl transition-transform duration-200 hover:-translate-y-1 shadow-xl ${s.glow} ${isCurrentUser ? 'ring-4 ring-amber-400' : ''}`}
    >
      {isChampion && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-3.5 py-1 text-[11px] font-black uppercase tracking-wider text-amber-950 shadow-lg border border-amber-900/30">
          👑 Jungle Chieftain
        </div>
      )}

      <div className="mb-2 text-4xl">{MEDALS[place - 1]}</div>

      <div
        className={`mb-3 flex ${s.avatarSize} items-center justify-center rounded-full overflow-hidden bg-gradient-to-br ${s.bg} ${s.text} font-black shadow-lg ${s.glow} ring-3 ${s.ring}`}
      >
        {entry.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.avatarUrl}
            alt={entry.username}
            className="h-full w-full object-cover"
          />
        ) : (
          initial
        )}
      </div>

      <p
        className={`max-w-[140px] truncate text-sm font-black ${
          isCurrentUser ? 'text-amber-700' : 'text-amber-950'
        }`}
      >
        {entry.username}
      </p>

      {isCurrentUser && (
        <span className="mt-1 rounded-full bg-amber-200/90 border border-amber-900/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-950">
          Scout You
        </span>
      )}

      <p className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-black tabular-nums text-amber-950">
          {entry.highScore}
        </span>
        <span className="text-xs font-black text-amber-800">pts</span>
      </p>
    </div>
  );
}

// ─── Rank row ───────────────────────────────────────────
function RankRow({
  entry,
  isCurrentUser,
}: {
  entry: Entry;
  isCurrentUser: boolean;
}) {
  const initial = entry.username[0]?.toUpperCase() ?? '?';
  const rank = Number(entry.rank);

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 transition sm:px-5 ${
        isCurrentUser
          ? 'bg-amber-100/90'
          : 'hover:bg-amber-100/50'
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black tabular-nums border ${
          isCurrentUser
            ? 'bg-amber-400 text-amber-950 border-amber-900/30 shadow-md'
            : 'bg-amber-200/70 text-amber-900 border-amber-900/20'
        }`}
      >
        #{rank}
      </span>

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl overflow-hidden bg-gradient-to-br from-amber-300 to-yellow-400 text-sm font-black text-amber-950 shadow-sm border border-amber-900/30">
        {entry.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.avatarUrl}
            alt={entry.username}
            className="h-full w-full object-cover"
          />
        ) : (
          initial
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-black ${
            isCurrentUser ? 'text-amber-900' : 'text-amber-950'
          }`}
        >
          {entry.username}
        </p>
        {isCurrentUser && (
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-700">
            ★ You
          </p>
        )}
      </div>

      <div className="text-right">
        <p className="text-lg font-black tabular-nums text-amber-950">
          {entry.highScore}
        </p>
        <p className="text-[10px] font-black uppercase tracking-wider text-amber-800/70">
          pts
        </p>
      </div>
    </div>
  );
}

// ─── Current user card ─────────────────────────────────
function CurrentUserCard({
  currentUser,
  userAvatar,
  difficulty,
}: {
  currentUser: CurrentUser;
  userAvatar?: string | null;
  difficulty: DifficultyFilter;
}) {
  const tab = DIFFICULTY_TABS.find((t) => t.value === difficulty)!;
  const avatar = currentUser.avatarUrl || userAvatar;
  const initial = currentUser.username[0]?.toUpperCase() ?? '?';

  return (
    <div className="mb-6 overflow-hidden rounded-3xl border-3 border-amber-900/40 bg-gradient-to-r from-amber-200 via-yellow-200 to-amber-300 shadow-xl shadow-amber-950/20">
      <div className="flex items-center gap-4 p-4 sm:p-5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl overflow-hidden bg-white/95 text-2xl shadow-md border-2 border-amber-900/30">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt={currentUser.username}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-black text-amber-950">{initial}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-[0.15em] text-amber-900/80">
            Your Scout Rank · {tab.emoji} {tab.label}
          </p>
          <p className="truncate text-xl font-black text-amber-950 sm:text-2xl">
            #{Number(currentUser.rank)}
            <span className="ml-2 text-sm font-bold text-amber-900/80">
              as @{currentUser.username}
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black tabular-nums text-amber-950">
            {currentUser.highScore}
          </p>
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-900/70">
            pts
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Loading skeleton ───────────────────────────────────
function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border-2 border-white/60 bg-white/70 p-5"
          >
            <div className="mx-auto mb-3 h-10 w-10 rounded-full bg-slate-200" />
            <div className="mx-auto mb-3 h-16 w-16 rounded-full bg-slate-200" />
            <div className="mx-auto mb-2 h-3 w-24 rounded bg-slate-200" />
            <div className="mx-auto h-6 w-12 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/60 bg-white/70">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 border-b border-slate-100 px-5 py-3 last:border-0"
          >
            <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200" />
            <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
            <div className="ml-auto h-5 w-12 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Empty state ────────────────────────────────────────
function EmptyState({ difficulty }: { difficulty: DifficultyFilter }) {
  const tab = DIFFICULTY_TABS.find((t) => t.value === difficulty)!;
  return (
    <div className="rounded-2xl border border-white/60 bg-white/90 p-12 text-center shadow-xl backdrop-blur-xl">
      <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-yellow-300 to-amber-500 text-4xl shadow-lg shadow-amber-500/30">
        🍌
      </div>
      <h2 className="mb-2 text-xl font-extrabold text-slate-900">
        No {tab.label} champions yet
      </h2>
      <p className="mb-6 text-sm text-slate-500">
        Be the first to earn a spot on this leaderboard.
      </p>
      <Link
        href="/play"
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-6 py-3 font-bold text-amber-950 shadow-lg shadow-amber-500/30 transition hover:from-amber-500 hover:to-yellow-600"
      >
        Play {tab.label} Now 🍌
      </Link>
    </div>
  );
}

// ─── Error banner ───────────────────────────────────────
function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm"
    >
      <span className="text-lg leading-none">⚠️</span>
      <p className="flex-1 text-sm font-semibold text-red-700">{message}</p>
      <button
        onClick={onRetry}
        className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-200"
      >
        Retry
      </button>
    </div>
  );
}
