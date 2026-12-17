import React from 'react';
import { ChangeCategory, DeploymentStatus, RiskBand } from '../types/aegis';

export function ChangeTypeBadge({ type }: { type: ChangeCategory }) {
  const styles: Record<ChangeCategory, string> = {
    Infra: 'bg-blue-500/10 text-blue-500 border-blue-500/25 dark:text-blue-400',
    'DB Migration': 'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:text-amber-400',
    Config: 'bg-sky-500/10 text-sky-600 border-sky-500/25 dark:text-sky-400',
    'App Code': 'bg-slate-500/10 text-slate-600 border-slate-500/25 dark:text-slate-300',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${styles[type]}`}
    >
      {type}
    </span>
  );
}

export function RiskScorePill({ score }: { score: number }) {
  const band: RiskBand = score >= 70 ? 'Critical' : score >= 35 ? 'Elevated' : 'Low';
  const style =
    band === 'Critical'
      ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30'
      : band === 'Elevated'
        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-mono font-semibold border ${style}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          band === 'Critical'
            ? 'bg-red-500'
            : band === 'Elevated'
              ? 'bg-amber-500'
              : 'bg-emerald-500'
        }`}
      />
      {score}/100
    </span>
  );
}

export function StatusBadge({ status }: { status: DeploymentStatus }) {
  const styles: Record<DeploymentStatus, string> = {
    Blocked: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30',
    'Canary Approved': 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
    Passed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    'Rolled Back': 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/35',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function InfoTooltip({ text }: { text: string }) {
  return (
    <span
      title={text}
      aria-label={text}
      className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-mono border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-help ml-1"
    >
      ?
    </span>
  );
}

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}
