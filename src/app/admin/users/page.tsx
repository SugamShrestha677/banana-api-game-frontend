'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import ConfirmModal from '@/components/admin/ConfirmModal';

type Role = 'user' | 'admin';

type AdminUser = {
  id: string;
  username: string;
  email: string;
  role: Role;
  highScore: number;
  banned: boolean;
  bannedAt: string | null;
  bannedReason: string | null;
  avatarUrl: string | null;
  createdAt: string;
};

type Stats = { totalUsers: number; totalGames: number; totalAnswers: number; totalBanned: number };
type ListResponse = { users: AdminUser[]; total: number };

type ActionType = 'ban' | 'unban' | 'promote' | 'demote' | 'delete';
type Pending = { type: ActionType; user: AdminUser } | null;

const PAGE_SIZE = 20;

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);

  const [pending, setPending] = useState<Pending>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // ─── Fetch ──────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
      if (search) params.set('search', search);
      const res = (await apiRequest(`/admin/users?${params.toString()}`)) as ListResponse;
      setUsers(res.users);
      setTotal(res.total);
    } catch (err) {
      setError((err as Error).message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [offset, search]);

  const fetchStats = useCallback(async () => {
    try {
      setStats((await apiRequest('/admin/stats')) as Stats);
    } catch {}
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);
  useEffect(() => { fetchStats(); }, [fetchStats]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setOffset(0); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // ─── Actions ────────────────────────────────────────
  function showToast(ok: boolean, msg: string) {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  }

  async function performAction() {
    if (!pending) return;
    setActionLoading(true);
    try {
      const { type, user } = pending;
      if (type === 'delete') {
        await apiRequest(`/admin/users/${user.id}`, { method: 'DELETE' });
        showToast(true, `${user.username} deleted`);
      } else if (type === 'ban') {
        await apiRequest(`/admin/users/${user.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ banned: true, bannedReason: 'Admin action' }),
        });
        showToast(true, `${user.username} banned`);
      } else if (type === 'unban') {
        await apiRequest(`/admin/users/${user.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ banned: false }),
        });
        showToast(true, `${user.username} unbanned`);
      } else if (type === 'promote') {
        await apiRequest(`/admin/users/${user.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ role: 'admin' }),
        });
        showToast(true, `${user.username} promoted to admin`);
      } else if (type === 'demote') {
        await apiRequest(`/admin/users/${user.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ role: 'user' }),
        });
        showToast(true, `${user.username} demoted to user`);
      }
      setPending(null);
      await Promise.all([fetchUsers(), fetchStats()]);
    } catch (err) {
      showToast(false, (err as Error).message || 'Action failed');
      setPending(null);
    } finally {
      setActionLoading(false);
    }
  }

  const confirm = pending
    ? {
        ban: { title: 'Ban this user?', message: `${pending.user.username} will be locked out immediately. All their sessions will be revoked.`, confirmLabel: 'Ban user', variant: 'warning' as const },
        unban: { title: 'Unban this user?', message: `${pending.user.username} will be able to log in again.`, confirmLabel: 'Unban user', variant: 'default' as const },
        promote: { title: 'Promote to admin?', message: `${pending.user.username} will gain full admin access. Their sessions will be revoked to enforce the new role.`, confirmLabel: 'Promote', variant: 'warning' as const },
        demote: { title: 'Demote to user?', message: `${pending.user.username} will lose admin access. Their sessions will be revoked to enforce the new role.`, confirmLabel: 'Demote', variant: 'warning' as const },
        delete: { title: 'Delete this user?', message: `This permanently deletes ${pending.user.username}, their games, achievements, and all associated data. This cannot be undone.`, confirmLabel: 'Delete permanently', variant: 'danger' as const },
      }[pending.type]
    : null;

  const pageStart = total === 0 ? 0 : offset + 1;
  const pageEnd = Math.min(offset + PAGE_SIZE, total);
  const hasPrev = offset > 0;
  const hasNext = offset + PAGE_SIZE < total;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {toast && (
        <div className={`mb-4 flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-semibold shadow-sm ${toast.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
          <span>{toast.ok ? '✅' : '⚠️'} {toast.msg}</span>
          <button onClick={() => setToast(null)} className="opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Users</h1>
        <p className="mt-1 text-sm text-slate-500">Manage player accounts, roles, and access.</p>
      </div>

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total Users" value={stats.totalUsers} icon="👥" accent="bg-slate-900" />
          <StatCard label="Games Played" value={stats.totalGames} icon="🎮" accent="bg-amber-500" />
          <StatCard label="Answers Recorded" value={stats.totalAnswers} icon="📝" accent="bg-emerald-500" />
          <StatCard label="Banned" value={stats.totalBanned} icon="🚫" accent="bg-red-500" />
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input
            type="text"
            placeholder="Search by username or email…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-9 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-200"
          />
        </div>
        <button
          onClick={() => { fetchUsers(); fetchStats(); }}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <svg className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" strokeLinecap="round" />
            <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          ⚠️ {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th align="right">High Score</Th>
                <Th>Joined</Th>
                <Th>Status</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <div className="text-3xl">👤</div>
                    <p className="mt-2 text-sm font-semibold text-slate-500">No users found</p>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === me?.id;
                  const initial = u.username[0]?.toUpperCase() ?? '?';
                  return (
                    <tr key={u.id} className={`transition ${u.banned ? 'bg-red-50/40' : 'hover:bg-slate-50/60'}`}>
                      <Td>
                        <div className="flex items-center gap-3">
                          {u.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={u.avatarUrl} alt="" className="h-9 w-9 rounded-lg object-cover ring-1 ring-slate-200" />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                              {initial}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {u.username}
                              {isSelf && <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">(you)</span>}
                            </p>
                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </Td>
                      <Td><RoleBadge role={u.role} /></Td>
                      <Td align="right">
                        <span className="text-sm font-bold tabular-nums text-slate-900">{u.highScore}</span>
                      </Td>
                      <Td>
                        <span className="text-xs text-slate-500">
                          {new Date(u.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </Td>
                      <Td><StatusBadge banned={u.banned} /></Td>
                      <Td align="right">
                        <RowActions user={u} isSelf={isSelf} onAction={(type) => setPending({ type, user: u })} />
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && users.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
            <span>Showing {pageStart}–{pageEnd} of {total}</span>
            <div className="flex gap-2">
              <button
                disabled={!hasPrev}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-bold transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={!hasNext}
                onClick={() => setOffset(offset + PAGE_SIZE)}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-bold transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!pending}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel ?? 'Confirm'}
        variant={confirm?.variant ?? 'default'}
        loading={actionLoading}
        onConfirm={performAction}
        onCancel={() => !actionLoading && setPending(null)}
      />
    </div>
  );
}

// ─── Subcomponents ─────────────────────────────────────
function StatCard({ label, value, icon, accent }: { label: string; value: number; icon: string; accent: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accent} text-lg`}>{icon}</div>
      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-xl font-extrabold tabular-nums text-slate-900">{value.toLocaleString()}</p>
      </div>
    </div>
  );
}

function Th({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return (
    <th className={`px-4 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      {children}
    </th>
  );
}

function Td({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return <td className={`px-4 py-3 ${align === 'right' ? 'text-right' : ''}`}>{children}</td>;
}

function RoleBadge({ role }: { role: Role }) {
  return role === 'admin' ? (
    <span className="inline-flex items-center gap-1 rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
      👑 Admin
    </span>
  ) : (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
      User
    </span>
  );
}

function StatusBadge({ banned }: { banned: boolean }) {
  return banned ? (
    <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-red-700">
      🚫 Banned
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
      ● Active
    </span>
  );
}

function RowActions({
  user,
  isSelf,
  onAction,
}: {
  user: AdminUser;
  isSelf: boolean;
  onAction: (type: ActionType) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  function act(type: ActionType) { setOpen(false); onAction(type); }

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={isSelf}
        className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="User actions"
      >
        •••
      </button>
      {open && !isSelf && (
        <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          {user.role === 'user' ? (
            <MenuItem onClick={() => act('promote')} icon="👑">Promote to admin</MenuItem>
          ) : (
            <MenuItem onClick={() => act('demote')} icon="⬇️">Demote to user</MenuItem>
          )}
          {user.banned ? (
            <MenuItem onClick={() => act('unban')} icon="✅">Unban</MenuItem>
          ) : (
            <MenuItem onClick={() => act('ban')} icon="🚫">Ban user</MenuItem>
          )}
          <div className="border-t border-slate-100">
            <MenuItem onClick={() => act('delete')} icon="🗑️" danger>Delete</MenuItem>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({ onClick, icon, children, danger }: { onClick: () => void; icon: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold transition ${danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'}`}
    >
      <span aria-hidden="true">{icon}</span> {children}
    </button>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i}>
          <td colSpan={6} className="px-4 py-3">
            <div className="h-10 animate-pulse rounded bg-slate-100" />
          </td>
        </tr>
      ))}
    </>
  );
}
