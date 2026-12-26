import React from 'react';
import { Clock } from 'lucide-react';
import { formatDuration } from '../lib/scoring';

interface ExamFrameProps {
  title: string;
  subtitle?: string;
  secondsLeft?: number;
  totalSeconds?: number;
  progressPct?: number;
  metaLabel?: string;
  topLeftExtra?: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function ExamFrame({
  title,
  subtitle,
  secondsLeft,
  totalSeconds,
  progressPct,
  metaLabel,
  topLeftExtra,
  footerLeft,
  footerRight,
  children,
  maxWidthClass = 'max-w-[960px]',
}: ExamFrameProps) {
  const computedProgress =
    typeof progressPct === 'number'
      ? Math.min(100, Math.max(0, progressPct))
      : typeof secondsLeft === 'number' && typeof totalSeconds === 'number' && totalSeconds > 0
        ? Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100))
        : null;

  const isLowTime = typeof secondsLeft === 'number' && secondsLeft <= 15;

  return (
    <div
      className={`${maxWidthClass} mx-auto bg-white border border-slate-200 rounded-2xl shadow-[0_6px_28px_rgba(15,23,42,0.06)] overflow-hidden`}
    >
      {/* DET-style thin top progress bar */}
      {computedProgress !== null && (
        <div className="h-1.5 w-full bg-slate-100 overflow-hidden" aria-hidden="true">
          <div
            className={`h-full transition-transform duration-300 ease-out origin-left ${
              isLowTime ? 'bg-red-600' : 'bg-[#1466A6]'
            }`}
            style={{ transform: `scaleX(${computedProgress / 100})` }}
          />
        </div>
      )}

      {/* Clean exam header row */}
      <div className="px-6 sm:px-10 pt-5 pb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {typeof secondsLeft === 'number' ? (
            <span
              className={`inline-flex items-center gap-2 text-base sm:text-lg font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                isLowTime ? 'text-red-700' : 'text-slate-700'
              }`}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              <Clock
                className={`w-5 h-5 ${isLowTime ? 'text-red-600' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              {formatDuration(secondsLeft)}
            </span>
          ) : null}
          {topLeftExtra}
        </div>

        {metaLabel && (
          <span className="text-xs sm:text-sm font-medium text-slate-500 whitespace-nowrap shrink-0">
            {metaLabel}
          </span>
        )}
      </div>

      {/* Main question body */}
      <div className="px-6 sm:px-12 pb-8 pt-2 sm:pt-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{subtitle}</p>
          )}
        </div>

        {children}
      </div>

      {/* Signature DET bottom bar with right-aligned primary action */}
      {(footerLeft || footerRight) && (
        <div className="px-6 sm:px-10 py-5 bg-[#FAFBFD] border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">{footerLeft}</div>
          <div className="flex items-center gap-3 shrink-0">{footerRight}</div>
        </div>
      )}
    </div>
  );
}
