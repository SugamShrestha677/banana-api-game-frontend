'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import AvatarUploader from '@/components/profile/AvatarUploader';
import GameNav from '../../components/game/GameNav';
import JungleBackground from '../../components/game/JungleBackground';

// ─── Types ─────────────────────────────────────────────
type ProfileUser = {
  id: string;
  username: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  highScore: number;
  createdAt: string;
};

type Stats = {
  gamesPlayed: number;
  totalAnswers: number;
  correctAnswers: number;
  accuracy: number;
  bestStreak: number;
  rank: number | null;
  achievements?: {
    summary: {
      total: number;
      unlockedCount: number;
      lockedCount: number;
      completionPercentage: number;
      badgeScore: number;
      title: string;
    };
    recentOwned: Array<{
      id: string;
      name: string;
      icon: string;
      tier: string;
      description: string;
    }>;
  };
};

type StatsResponse = {
  user: ProfileUser;
  stats: Stats;
};

// ─── Page ──────────────────────────────────────────────
export default function ProfilePage() {
  const { user: ctxUser, loading: authLoading } = useAuth();

  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!ctxUser) return; // guard handled by layout

    (async () => {
      try {
        const res: StatsResponse = await apiRequest('/users/me/stats');
        setData(res);
      } catch (err) {
        setError((err as Error).message || 'Could not load your profile.');
      } finally {
        setLoading(false);
      }
    })();
  }, [authLoading, ctxUser]);

  if (loading) return <ProfileSkeleton />;
  if (error || !data) return <ProfileError message={error} />;

  const { user, stats } = data;
  const initial = user.username[0]?.toUpperCase() ?? '?';
  const joined = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden text-slate-900 selection:bg-amber-400 selection:text-amber-950">
      <JungleBackground />
      <GameNav />

      <main className="relative z-10 mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {/* ─── Hero card ────────────────────────── */}
        <section className="relative overflow-hidden rounded-3xl border-4 border-amber-950/70 bg-amber-50/95 shadow-2xl backdrop-blur-xl">
          <div className="h-24 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 border-b-2 border-amber-900/20" />
          <div className="px-6 pb-6 sm:px-8">
            <div className="-mt-12 flex flex-col items-center gap-4 sm:flex-row sm:items-end">
              {/* ─── Profile picture with upload overlay ────────── */}
              <AvatarUploader />

              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/30 bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-950 mb-1">
                  <span>📜</span> OFFICIAL SCOUT PASSPORT
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-950 font-comic">
                  {user.username}
                </h1>
                <p className="mt-0.5 text-xs font-bold text-amber-900/70">{user.email}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <RoleBadge role={user.role} />
                  <span className="rounded-full border border-amber-900/20 bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-900">
                    Joined {joined}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href="/play"
                  className="rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 px-4 py-2.5 text-xs sm:text-sm font-black text-amber-950 shadow-md transition hover:brightness-110 active:scale-95 cursor-pointer"
                >
                  🌴 Play Trails
                </Link>
                <Link
                  href="/achievements"
                  className="rounded-2xl border-2 border-amber-900/30 bg-amber-200/90 px-4 py-2.5 text-xs sm:text-sm font-black text-amber-950 shadow-sm transition hover:bg-amber-300 active:scale-95 cursor-pointer"
                >
                  🏺 Relic Hut
                </Link>
                <Link
                  href="/leaderboard"
                  className="rounded-2xl border-2 border-amber-900/30 bg-amber-200/90 px-4 py-2.5 text-xs sm:text-sm font-black text-amber-950 shadow-sm transition hover:bg-amber-300 active:scale-95 cursor-pointer"
                >
                  🏆 Hall of Fame
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Stats grid ───────────────────────── */}
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-xs font-black uppercase tracking-wider text-amber-950">
              Scout Expedition Stats
            </h2>
            <span className="text-[11px] font-bold text-amber-900/70">
              Season Record
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <StatCard
              icon="🏆"
              label="Jungle Best"
              value={user.highScore}
              accent="amber"
            />
            <StatCard
              icon="📊"
              label="Leaderboard Rank"
              value={stats.rank ? `#${stats.rank}` : '—'}
              accent="orange"
            />
            <StatCard
              icon="🎯"
              label="Solve Accuracy"
              value={`${stats.accuracy}%`}
              accent="green"
            />
            <StatCard
              icon="🏅"
              label="Relics Unlocked"
              value={`${stats.achievements?.summary.unlockedCount ?? 0} / ${stats.achievements?.summary.total ?? 16}`}
              accent="red"
            />
          </div>

          {/* Secondary line: games played + answers */}
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-black">
            <span className="rounded-xl border border-amber-900/20 bg-amber-100/90 px-3 py-1 text-amber-950 shadow-xs">
              🌴 {stats.gamesPlayed} {stats.gamesPlayed === 1 ? 'trail run' : 'trail runs'} completed
            </span>
            <span className="rounded-xl border border-amber-900/20 bg-amber-100/90 px-3 py-1 text-amber-950 shadow-xs">
              🍌 {stats.correctAnswers} / {stats.totalAnswers} riddles cracked
            </span>
            {stats.achievements && (
              <span className="rounded-xl border border-amber-900/20 bg-amber-100/90 px-3 py-1 text-amber-950 shadow-xs">
                ⭐ {stats.achievements.summary.badgeScore} Relic XP
              </span>
            )}
          </div>
        </section>

        {/* ─── Badges Showcase ───────────────────── */}
        <section className="mt-6">
          <div className="overflow-hidden rounded-3xl border-3 border-amber-950/70 bg-amber-50/95 p-6 shadow-xl backdrop-blur-xl">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">🏺</span>
                  <h2 className="text-lg font-black text-amber-950">Relic Collection Showcase</h2>
                </div>
                <p className="mt-0.5 text-xs font-bold text-amber-900/80">
                  Scout Rank: <span className="font-black text-amber-950">👑 {stats.achievements?.summary.title ?? 'Banana Novice'}</span> •{' '}
                  {stats.achievements?.summary.unlockedCount ?? 0} of {stats.achievements?.summary.total ?? 16} Unlocked (
                  {stats.achievements?.summary.completionPercentage ?? 0}%)
                </p>
              </div>

              <Link
                href="/achievements"
                className="inline-flex items-center gap-1.5 self-start rounded-xl border border-amber-900/30 bg-amber-200/90 px-4 py-2 text-xs font-black text-amber-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
              >
                View Relic Vault →
              </Link>
            </div>

            {/* Showcase Cards */}
            {stats.achievements?.recentOwned && stats.achievements.recentOwned.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {stats.achievements.recentOwned.map((ach) => (
                  <div
                    key={ach.id}
                    className="flex items-center gap-3 rounded-2xl border-2 border-amber-900/20 bg-amber-100/80 p-3 shadow-xs"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-900/20 bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-500 text-2xl shadow-sm">
                      {ach.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-black text-amber-950">{ach.name}</p>
                      <p className="text-[10px] uppercase font-bold text-amber-700">{ach.tier}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 p-4 text-center">
                <p className="text-xs font-bold text-slate-600">
                  No badges unlocked yet! Play the banana quiz to claim your first badge. 🍌
                </p>
                <Link
                  href="/play"
                  className="mt-2 inline-block rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-sm hover:bg-amber-500"
                >
                  Play Banana Game
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* ─── Change password ─────────────────── */}
        <section className="mt-6">
          <ChangePasswordCard />
        </section>

        {/* Footer */}
        <p className="mt-10 text-center text-xs font-black text-amber-900/70">
          Banana Expedition Scout ID • Every riddle cracked brings honor! 🐵🍌
        </p>
      </main>
    </div>
  );
}

// ─── Stat card ─────────────────────────────────────────
const ACCENTS = {
  amber: 'from-amber-400 to-yellow-500 text-amber-950',
  orange: 'from-orange-400 to-amber-500 text-orange-950',
  green: 'from-emerald-400 to-green-500 text-emerald-950',
  red: 'from-rose-400 to-red-500 text-rose-950',
} as const;

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: string;
  label: string;
  value: string | number;
  accent: keyof typeof ACCENTS;
}) {
  return (
    <div className="group rounded-3xl border-3 border-amber-950/70 bg-amber-50/95 p-4 shadow-md backdrop-blur-xl transition-all duration-200 hover:-translate-y-1">
      <div
        className={`mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${ACCENTS[accent]} text-lg shadow-sm border border-amber-900/20`}
      >
        {icon}
      </div>
      <p className="text-[10px] font-black uppercase tracking-wider text-amber-900/70">
        {label}
      </p>
      <p className="mt-1 text-2xl font-black tabular-nums text-amber-950">
        {value}
      </p>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border ${
        isAdmin
          ? 'bg-purple-100 text-purple-900 border-purple-900/30'
          : 'bg-emerald-100 text-emerald-900 border-emerald-900/30'
      }`}
    >
      {isAdmin ? '👑 Admin' : '✓ Explorer Scout'}
    </span>
  );
}

// ─── Change password card ──────────────────────────────
function ChangePasswordCard() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (next.length < 6) return setError('New password must be at least 6 characters.');
    if (next !== confirm) return setError('New passwords do not match.');
    if (next === current) return setError('New password must be different.');

    setLoading(true);
    try {
      const res = await apiRequest('/users/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      setSuccess(res.message || 'Password changed successfully.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl border-3 border-amber-950/70 bg-amber-50/95 shadow-xl backdrop-blur-xl">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-amber-100/60 cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-900/30 bg-amber-200 text-lg shadow-sm">
            🔐
          </div>
          <div>
            <p className="text-sm font-black text-amber-950">Jungle Lockbox (Change Password)</p>
            <p className="text-xs font-bold text-amber-900/70">Update your account expedition secret</p>
          </div>
        </div>
        <svg
          className={`h-5 w-5 text-amber-900/70 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.06l3.71-3.83a.75.75 0 1 1 1.08 1.04l-4.25 4.39a.75.75 0 0 1-1.08 0L5.21 8.27a.75.75 0 0 1 .02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="space-y-4 border-t-2 border-amber-900/15 px-5 py-5">
          {success && (
            <div className="rounded-2xl border-2 border-emerald-600/40 bg-emerald-100 px-3.5 py-2.5 text-xs font-black text-emerald-900 shadow-sm">
              ✅ {success}
            </div>
          )}
          {error && (
            <div className="rounded-2xl border-2 border-rose-600/40 bg-rose-100 px-3.5 py-2.5 text-xs font-black text-rose-900 shadow-sm">
              ⚠️ {error}
            </div>
          )}

          <PasswordField
            label="Current Password"
            value={current}
            onChange={setCurrent}
            show={show}
            disabled={loading}
            autoComplete="current-password"
          />
          <PasswordField
            label="New Password"
            value={next}
            onChange={setNext}
            show={show}
            disabled={loading}
            autoComplete="new-password"
            hint="At least 6 characters"
          />
          <PasswordField
            label="Confirm New Password"
            value={confirm}
            onChange={setConfirm}
            show={show}
            disabled={loading}
            autoComplete="new-password"
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <input
                type="checkbox"
                checked={show}
                onChange={(e) => setShow(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-amber-500 focus:ring-amber-400"
              />
              Show passwords
            </label>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2.5 text-sm font-bold text-amber-950 shadow-md shadow-amber-500/30 transition hover:from-amber-500 hover:to-yellow-600 disabled:opacity-60"
            >
              {loading ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  show,
  disabled,
  autoComplete,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  disabled: boolean;
  autoComplete: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
        disabled={disabled}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-400/25 disabled:opacity-60"
      />
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────
function FloatingBananas() {
  const positions = [
    { left: '5%', top: '10%', size: 'text-5xl', delay: '0s', duration: '9s', opacity: 'opacity-25' },
    { left: '88%', top: '15%', size: 'text-6xl', delay: '1.5s', duration: '11s', opacity: 'opacity-20' },
    { left: '12%', top: '80%', size: 'text-5xl', delay: '0.8s', duration: '10s', opacity: 'opacity-20' },
    { left: '82%', top: '78%', size: 'text-4xl', delay: '2.2s', duration: '8s', opacity: 'opacity-25' },
  ];
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 select-none">
        {positions.map((b, i) => (
          <span
            key={i}
            className={`banana-float absolute ${b.size} ${b.opacity}`}
            style={{
              left: b.left,
              top: b.top,
              animationDelay: b.delay,
              animationDuration: b.duration,
            }}
          >
            🍌
          </span>
        ))}
      </div>
      <style>{`
        @keyframes banana-float {
          0%, 100% { transform: translateY(0) rotate(-10deg); }
          50%      { transform: translateY(-24px) rotate(10deg); }
        }
        .banana-float { animation: banana-float 9s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .banana-float { animation: none; } }
      `}</style>
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden text-slate-900">
      <JungleBackground />
      <GameNav />
      <main className="relative z-10 flex flex-1 items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 rounded-3xl border-4 border-amber-900/30 bg-amber-100/95 px-8 py-6 text-base font-black text-amber-950 shadow-2xl backdrop-blur-xl animate-bounce">
          <span className="text-3xl animate-spin">🍌</span>
          <span>Loading Jungle Scout Passport…</span>
        </div>
      </main>
    </div>
  );
}

function ProfileError({ message }: { message: string }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden text-slate-900">
      <JungleBackground />
      <GameNav />
      <main className="relative z-10 flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border-4 border-rose-900/40 bg-amber-50 p-6 text-center shadow-2xl backdrop-blur-xl">
          <div className="mb-3 text-4xl">⚠️</div>
          <h1 className="mb-2 text-lg font-black text-amber-950">
            Could Not Load Jungle Passport
          </h1>
          <p className="mb-5 text-xs font-bold text-amber-900/70">{message || 'Please check your connection and try again.'}</p>
          <Link
            href="/play"
            className="inline-block rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 px-6 py-2.5 text-xs font-black text-amber-950 shadow-md hover:brightness-110 active:scale-95"
          >
            Back to Trails 🌴
          </Link>
        </div>
      </main>
    </div>
  );
}
