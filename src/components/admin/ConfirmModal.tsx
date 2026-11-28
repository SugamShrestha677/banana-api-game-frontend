'use client';

import { useEffect } from 'react';

type Variant = 'danger' | 'warning' | 'default';

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: Variant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const VARIANTS: Record<Variant, { icon: string; confirmClass: string; iconClass: string }> = {
  danger: {
    icon: '🗑️',
    confirmClass: 'bg-red-600 hover:bg-red-700',
    iconClass: 'bg-red-100 text-red-600',
  },
  warning: {
    icon: '⚠️',
    confirmClass: 'bg-amber-600 hover:bg-amber-700',
    iconClass: 'bg-amber-100 text-amber-600',
  },
  default: {
    icon: '✅',
    confirmClass: 'bg-slate-900 hover:bg-slate-800',
    iconClass: 'bg-slate-100 text-slate-600',
  },
};

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'default',
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !loading && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;
  const v = VARIANTS[variant];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => !loading && onCancel()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${v.iconClass} text-2xl`}>
          {v.icon}
        </div>
        <h3 className="mb-2 text-center text-lg font-extrabold text-slate-900">{title}</h3>
        <p className="mb-6 text-center text-sm leading-relaxed text-slate-500">{message}</p>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-bold text-white transition disabled:opacity-60 ${v.confirmClass}`}
          >
            {loading ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}