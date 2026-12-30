import React, { useEffect, useId, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    loading?: boolean;
  }
> = ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }) => {
  const variants = {
    primary:
      'bg-gradient-brand text-white hover:brightness-110 shadow-[0_6px_22px_rgba(79,140,255,0.28)] border border-white/10',
    secondary:
      'bg-slate-800/70 text-slate-100 hover:bg-slate-700/80 border border-slate-700/80',
    ghost:
      'bg-transparent text-slate-300 hover:text-white hover:bg-white/5 border border-transparent',
    danger:
      'bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 border border-rose-500/35',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5 min-h-[34px]',
    md: 'px-4 py-2 text-sm gap-2 min-h-[40px]',
    lg: 'px-6 py-3 text-sm gap-2 min-h-[46px]',
  };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
};

export const Panel: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { subtle?: boolean }
> = ({ className, subtle, ...props }) => (
  <div
    className={cn(
      subtle ? 'glass-panel-subtle' : 'glass-panel',
      'rounded-2xl',
      className
    )}
    {...props}
  />
);

export const AnimatedNumber: React.FC<{ value: number; suffix?: string; className?: string }> = ({
  value,
  suffix = '',
  className,
}) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduce-motion');
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const duration = 420;
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + diff * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className={cn('tabular-nums font-mono', className)}>
      {display}
      {suffix}
    </span>
  );
};

export const ProgressBar: React.FC<{
  value: number;
  max?: number;
  tone?: 'brand' | 'cyan' | 'emerald' | 'amber' | 'rose';
  height?: string;
  label?: string;
}> = ({ value, max = 100, tone = 'brand', height = 'h-2', label }) => {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const tones = {
    brand: 'bg-gradient-to-r from-[#4F8CFF] to-[#8B5CF6]',
    cyan: 'bg-gradient-to-r from-[#22D3EE] to-[#4F8CFF]',
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    rose: 'bg-rose-400',
  };
  return (
    <div
      className={cn('w-full rounded-full bg-slate-800/80 overflow-hidden', height)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500 ease-out', tones[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const ScoreRing: React.FC<{
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}> = ({ score, size = 128, strokeWidth = 10, label = 'Readiness' }) => {
  const gradId = useId();
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4F8CFF" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 550ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <AnimatedNumber value={clamped} className="text-2xl font-semibold text-white leading-none" />
        <span className="mt-1 text-[11px] text-slate-400">{label}</span>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <Panel subtle className="p-8 md:p-10 text-center flex flex-col items-center justify-center">
    <div className="h-12 w-12 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-cyan-300 mb-4">
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-white">{title}</h3>
    <p className="mt-2 max-w-md text-sm text-slate-400 leading-relaxed">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </Panel>
);

export const ErrorBanner: React.FC<{
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}> = ({ message, onRetry, onDismiss }) => (
  <div
    role="alert"
    className="rounded-xl border border-rose-500/35 bg-rose-950/35 px-4 py-3 text-sm text-rose-100 flex items-start gap-3"
  >
    <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
    <div className="flex-1 min-w-0">
      <p className="leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 text-xs font-medium text-rose-200 underline underline-offset-4 hover:text-white cursor-pointer"
        >
          Try again
        </button>
      )}
    </div>
    {onDismiss && (
      <button onClick={onDismiss} aria-label="Dismiss error" className="text-rose-300 hover:text-white cursor-pointer">
        <X className="h-4 w-4" />
      </button>
    )}
  </div>
);

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <Panel className="max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h3 id="confirm-dialog-title" className="text-lg font-semibold text-white">
          {title}
        </h3>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </Panel>
    </div>
  );
};

export const SkeletonLines: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="space-y-3" aria-label="Loading content">
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={cn('h-4 rounded-lg skeleton-shimmer', idx === lines - 1 ? 'w-2/3' : 'w-full')}
      />
    ))}
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
    <div className="min-w-0">
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">{title}</h1>
      <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">{description}</p>
    </div>
    {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
  </div>
);

export const ToastRegion: React.FC<{
  toasts: Array<{ id: string; title: string; type: 'success' | 'error' | 'info' }>;
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'pointer-events-auto rounded-xl border px-4 py-3 text-sm backdrop-blur-md shadow-xl flex items-center gap-3',
            t.type === 'success' && 'bg-emerald-950/85 border-emerald-500/35 text-emerald-100',
            t.type === 'error' && 'bg-rose-950/85 border-rose-500/35 text-rose-100',
            t.type === 'info' && 'bg-slate-900/90 border-blue-500/35 text-slate-100'
          )}
        >
          {t.type === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />}
          {t.type === 'error' && <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />}
          {t.type === 'info' && <Info className="h-4 w-4 text-cyan-300 shrink-0" />}
          <span className="flex-1 leading-snug">{t.title}</span>
          <button
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const MethodologyInfo: React.FC<{ text: string }> = ({ text }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="How this score is calculated"
        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
      >
        <Info className="h-3.5 w-3.5" />
        <span>Methodology</span>
      </button>
      {open && (
        <div className="absolute left-0 top-6 z-40 w-80 max-w-[85vw] rounded-xl border border-slate-700 bg-slate-900/95 p-3.5 text-xs text-slate-300 leading-relaxed shadow-2xl">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="font-semibold text-white">Deterministic formula</span>
            <button onClick={() => setOpen(false)} aria-label="Close" className="text-slate-400 hover:text-white cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p>{text}</p>
        </div>
      )}
    </div>
  );
};

export const inputClass =
  'w-full rounded-xl bg-slate-900/80 border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#4F8CFF] focus:outline-none focus:ring-2 focus:ring-[#4F8CFF]/25 transition-colors';

export const labelClass = 'block text-xs font-medium text-slate-300 mb-1.5';
