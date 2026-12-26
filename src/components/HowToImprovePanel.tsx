import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { MODULE_IMPROVEMENT_GUIDES, type GuideSkillId } from '../data/studyGuides';

interface HowToImprovePanelProps {
  skillId: GuideSkillId;
  maxWidthClass?: string;
}

export function HowToImprovePanel({
  skillId,
  maxWidthClass = 'max-w-[960px]',
}: HowToImprovePanelProps) {
  const guide = MODULE_IMPROVEMENT_GUIDES[skillId];
  const [open, setOpen] = useState(false);
  const [bandIndex, setBandIndex] = useState(0);

  const activeBand = guide.bands[bandIndex];

  return (
    <section
      className={`${maxWidthClass} mx-auto mt-6 bg-white border border-slate-200 rounded-2xl overflow-hidden`}
      aria-label={`How to improve ${guide.title}`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
      >
        <div>
          <p className="text-sm font-semibold text-slate-900">
            How to improve · {guide.title} (0 → 160)
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Step-by-step study tactics by score band, daily drill formula, and mistakes to avoid
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1466A6] whitespace-nowrap shrink-0">
          {open ? 'Hide guide' : 'Show guide'}
          {open ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">{guide.summary}</p>
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              {guide.subscores}
            </span>
          </div>

          {/* Interactive 0 -> 160 Score Band Tabs */}
          <div>
            <div
              role="tablist"
              aria-label="Target score bands"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 mb-4"
            >
              {guide.bands.map((b, idx) => {
                const active = idx === bandIndex;
                return (
                  <button
                    key={b.band}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setBandIndex(idx)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#1466A6] shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                      {b.band}
                    </span>{' '}
                    · {b.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 rounded-xl bg-[#FAFBFD] border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Band {activeBand.band} · {activeBand.label} Strategy
                </h3>
                <span className="text-xs text-[#1466A6] font-medium">{activeBand.goal}</span>
              </div>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5 leading-relaxed">
                {activeBand.actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Daily Formula + Common Mistakes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100 text-sm">
            <div>
              <h4 className="font-semibold text-slate-900 mb-1.5">Daily drill formula</h4>
              <p className="text-slate-600 leading-relaxed">{guide.dailyFormula}</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-1.5">Common mistakes to avoid</h4>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-5 leading-relaxed">
                {guide.mistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
