import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  MODULE_IMPROVEMENT_GUIDES,
  STUDY_PLANS,
  type GuideSkillId,
  type StudyPlan,
} from '../data/studyGuides';
import { DiagnosticPlanner } from './DiagnosticPlanner';
import type { AppView, PracticeModuleType, SessionSubmitPayload } from '../types';

interface StudyPlansViewProps {
  onNavigate: (view: AppView) => void;
  onStartModule: (moduleType: PracticeModuleType) => void;
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
}

const STORAGE_KEY = 'verbaprep_study_plan_checks_v1';

export function StudyPlansView({
  onNavigate,
  onStartModule,
  onSaveSession,
}: StudyPlansViewProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<'custom' | StudyPlan['id']>('custom');
  const [completed, setCompleted] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [selectedGuideId, setSelectedGuideId] = useState<GuideSkillId>('read_select');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      // Ignore storage quota errors
    }
  }, [completed]);

  const plan = STUDY_PLANS.find((p) => p.id === selectedPlanId) || STUDY_PLANS[1];

  const allTaskIds = useMemo(
    () => plan.phases.flatMap((phase) => phase.tasks.map((t) => t.id)),
    [plan]
  );

  const doneCount = allTaskIds.filter((id) => Boolean(completed[id])).length;
  const pctDone = allTaskIds.length > 0 ? Math.round((doneCount / allTaskIds.length) * 100) : 0;

  const toggleTask = (taskId: string) => {
    setCompleted((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const resetCurrentPlan = () => {
    setCompleted((prev) => {
      const next = { ...prev };
      allTaskIds.forEach((id) => {
        delete next[id];
      });
      return next;
    });
  };

  const launchTask = (view: AppView, mod?: PracticeModuleType) => {
    if (view === 'practice' && mod) {
      onStartModule(mod);
    } else {
      onNavigate(view);
    }
  };

  const activeGuide = MODULE_IMPROVEMENT_GUIDES[selectedGuideId];

  return (
    <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-12">
      {/* Header + Plan Selector */}
      <div className="space-y-6 pb-6 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1466A6] mb-1.5">
              Structured Timelines · From 0 to 160
            </p>
            <h1
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Study Plans &amp; Prep Schedules
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Study plan durations"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start"
          >
            <button
              role="tab"
              type="button"
              aria-selected={selectedPlanId === 'custom'}
              onClick={() => setSelectedPlanId('custom')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPlanId === 'custom'
                  ? 'bg-white text-[#1466A6] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Diagnostic &amp; Custom
            </button>
            {STUDY_PLANS.map((p) => {
              const active = p.id === selectedPlanId;
              return (
                <button
                  key={p.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedPlanId(p.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1466A6] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {selectedPlanId === 'custom' ? (
        <DiagnosticPlanner
          onNavigate={onNavigate}
          onStartModule={onStartModule}
          onSaveSession={onSaveSession}
        />
      ) : (
      /* Selected Plan Card */
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-slate-500">
                {plan.durationLabel} · {plan.dailyMinutes} · Target gain: {plan.expectedGain}
              </p>
              <h2
                className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {plan.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {plan.overview}
              </p>
              <p className="text-xs text-slate-500 pt-1">
                <strong className="text-slate-700 font-semibold">Best for:</strong> {plan.bestFor}
              </p>
            </div>

            <div className="shrink-0 min-w-[200px] space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">Plan progress</span>
                <span
                  className="text-xl font-semibold text-[#1466A6] tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {pctDone}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1466A6] rounded-full transition-all duration-300"
                  style={{ width: `${pctDone}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  {doneCount} of {allTaskIds.length} milestones
                </span>
                {doneCount > 0 && (
                  <button
                    type="button"
                    onClick={resetCurrentPlan}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Phases & Checkable Tasks */}
        <div className="divide-y divide-slate-200">
          {plan.phases.map((phase) => (
            <div key={phase.id} className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{phase.title}</h3>
                  <p className="text-sm text-slate-600 mt-0.5">{phase.focus}</p>
                </div>
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
                  {phase.dailyTarget}
                </span>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {phase.tasks.map((task) => {
                  const isDone = Boolean(completed[task.id]);
                  return (
                    <div
                      key={task.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="flex items-start gap-3 text-left flex-1 cursor-pointer group"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                            isDone
                              ? 'bg-[#1466A6] border-[#1466A6] text-white'
                              : 'border-slate-300 bg-white group-hover:border-[#1466A6]'
                          }`}
                          aria-hidden="true"
                        >
                          {isDone && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className="space-y-0.5">
                          <span
                            className={`text-sm font-medium block ${
                              isDone ? 'text-slate-400 line-through' : 'text-slate-800'
                            }`}
                          >
                            {task.label}
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            ~{task.minutes} min
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => launchTask(task.targetView, task.targetModule)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#1466A6] bg-[#EAF4FC] rounded-lg hover:bg-[#DCEDF9] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        Open drill
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Full 0 → 160 Section Strategy Reference */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2
              className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              How to Improve Each Question Type (0 → 160)
            </h2>
            <p className="text-sm text-slate-600">
              Switch between skills to see exact tactics from foundation level through C2 mastery.
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {(Object.keys(MODULE_IMPROVEMENT_GUIDES) as GuideSkillId[]).map((id) => {
            const g = MODULE_IMPROVEMENT_GUIDES[id];
            const active = id === selectedGuideId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedGuideId(id)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#1466A6] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g.title.split('(')[0].trim()}
              </button>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-xl font-semibold text-slate-900">{activeGuide.title}</h3>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">{activeGuide.summary}</p>
            </div>
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              {activeGuide.subscores}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeGuide.bands.map((b) => (
              <div
                key={b.band}
                className="p-5 rounded-xl bg-[#FAFBFD] border border-slate-200 space-y-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="text-sm font-semibold text-[#1466A6] tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {b.band} · {b.label}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700">{b.goal}</p>
                <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5 leading-relaxed">
                  {b.actions.map((act) => (
                    <li key={act}>{act}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 text-sm">
            <div>
              <h4 className="font-semibold text-slate-900 mb-1.5">Daily drill formula</h4>
              <p className="text-slate-600 leading-relaxed">{activeGuide.dailyFormula}</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-1.5">Mistakes to avoid</h4>
              <ul className="space-y-1 text-slate-600 list-disc pl-5 leading-relaxed">
                {activeGuide.mistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
