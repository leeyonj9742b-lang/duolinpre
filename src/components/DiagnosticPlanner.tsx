import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  buildPersonalizedStudyPlan,
  DIAGNOSTIC_CTEST_BLANKS,
  DIAGNOSTIC_CTEST_SEGMENTS,
  DIAGNOSTIC_READING_PASSAGE_AFTER,
  DIAGNOSTIC_READING_PASSAGE_BEFORE,
  DIAGNOSTIC_READING_QUESTIONS,
  DIAGNOSTIC_WORDS,
  DIAGNOSTIC_WRITING_PROMPT,
  DIAGNOSTIC_WRITING_SECONDS,
  requestAiDiagnosticEvaluation,
  type DiagnosticGoals,
  type DiagnosticReport,
} from '../lib/diagnostic';
import { EXTRA_CHANNEL_SEARCH_LINKS, getVideoForSkill } from '../data/videoTutorials';
import { ScoreGauge } from './ScoreGauge';
import { DiagnosticVideoCard } from './DiagnosticVideoCard';
import type { AppView, PracticeModuleType, SessionSubmitPayload } from '../types';

interface DiagnosticPlannerProps {
  onNavigate: (view: AppView) => void;
  onStartModule: (moduleType: PracticeModuleType) => void;
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
}

const REPORT_STORAGE_KEY = 'verbaprep_custom_diagnostic_v2';
const CHECKS_STORAGE_KEY = 'verbaprep_custom_diagnostic_checks_v2';

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function DiagnosticPlanner({
  onNavigate,
  onStartModule,
  onSaveSession,
}: DiagnosticPlannerProps) {
  const [goals, setGoals] = useState<DiagnosticGoals>({
    targetScore: 120,
    remainingDays: 21,
    dailyHours: 1,
  });

  // Step 1 inputs
  const [cChars, setCChars] = useState<Record<string, string>>({});
  const [selectedWords, setSelectedWords] = useState<Record<string, boolean>>({});
  const [readingAnswers, setReadingAnswers] = useState<Record<string, number>>({});
  const [writingSample, setWritingSample] = useState('');

  // Writing countdown timer (3 minutes)
  const [writingTimeLeft, setWritingTimeLeft] = useState(DIAGNOSTIC_WRITING_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);

  // Submission / API status
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Step 2 + Step 3 persisted report & checkboxes
  const [report, setReport] = useState<DiagnosticReport | null>(() => {
    try {
      const raw = window.localStorage.getItem(REPORT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as DiagnosticReport) : null;
    } catch {
      return null;
    }
  });

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(CHECKS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const [showAdjuster, setShowAdjuster] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKS_STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [checkedItems]);

  useEffect(() => {
    if (!timerRunning || report) return;
    if (writingTimeLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setWritingTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, writingTimeLeft, report]);

  const orderedSlots = useMemo(() => {
    const out: Array<{ blankId: string; charIdx: number; key: string }> = [];
    DIAGNOSTIC_CTEST_BLANKS.forEach((b) => {
      b.suffix.split('').forEach((_, charIdx) => {
        out.push({ blankId: b.id, charIdx, key: `${b.id}:${charIdx}` });
      });
    });
    return out;
  }, []);

  const slotIndexMap = useMemo(() => {
    const m: Record<string, number> = {};
    orderedSlots.forEach((s, i) => {
      m[s.key] = i;
    });
    return m;
  }, [orderedSlots]);

  const liveWritingWords = writingSample.trim()
    ? writingSample.trim().split(/\s+/).length
    : 0;

  const selectedWordCount = Object.values(selectedWords).filter(Boolean).length;

  const getCBlankValue = (blankId: string, len: number): string => {
    let str = '';
    for (let i = 0; i < len; i += 1) {
      str += cChars[`${blankId}:${i}`] || '';
    }
    return str;
  };

  const handleCharChange = (slotIdx: number, key: string, raw: string) => {
    const letter = raw.replace(/[^a-zA-Z]/g, '').slice(-1).toLowerCase();
    setCChars((prev) => ({ ...prev, [key]: letter }));
    if (letter && slotIdx + 1 < orderedSlots.length) {
      inputRefs.current[slotIdx + 1]?.focus();
    }
  };

  const handleCharKeyDown = (
    slotIdx: number,
    key: string,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace') {
      if (cChars[key]) {
        e.preventDefault();
        setCChars((prev) => ({ ...prev, [key]: '' }));
      } else if (slotIdx > 0) {
        e.preventDefault();
        const prevKey = orderedSlots[slotIdx - 1].key;
        setCChars((prev) => ({ ...prev, [prevKey]: '' }));
        inputRefs.current[slotIdx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && slotIdx > 0) {
      e.preventDefault();
      inputRefs.current[slotIdx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && slotIdx + 1 < orderedSlots.length) {
      e.preventDefault();
      inputRefs.current[slotIdx + 1]?.focus();
    }
  };

  const toggleWord = (word: string) => {
    setSelectedWords((prev) => ({ ...prev, [word]: !prev[word] }));
  };

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async () => {
    if (Object.keys(readingAnswers).length < DIAGNOSTIC_READING_QUESTIONS.length) {
      setErrorMessage('Please answer both Interactive Reading questions before analyzing your level.');
      return;
    }
    if (liveWritingWords < 8) {
      setErrorMessage(
        'Please write at least 8 words in the Writing Sample so we can evaluate your English level.'
      );
      return;
    }

    setErrorMessage(null);
    setTimerRunning(false);
    setSubmitting(true);

    const cTestAnswers: Record<string, string> = {};
    DIAGNOSTIC_CTEST_BLANKS.forEach((b) => {
      cTestAnswers[b.id] = getCBlankValue(b.id, b.suffix.length);
    });

    try {
      const evaluated = await requestAiDiagnosticEvaluation({
        goals,
        cTestAnswers,
        selectedWords,
        readingAnswers,
        writingSample,
      });

      setReport(evaluated);
      setCheckedItems({});
      try {
        window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(evaluated));
        window.localStorage.removeItem(CHECKS_STORAGE_KEY);
      } catch {
        // Ignore storage limits
      }

      const elapsedSeconds = Math.max(60, DIAGNOSTIC_WRITING_SECONDS - writingTimeLeft + 180);
      await onSaveSession({
        moduleType: 'mock_test',
        promptId: 'diagnostic_ai_v2',
        promptTitle: `AI Diagnostic (${evaluated.overallRange} · ${evaluated.cefr})`,
        detScore: evaluated.overallMid,
        accuracyPct: Math.round(
          ((evaluated.cTestCorrect / evaluated.cTestTotal +
            evaluated.readSelectCorrect / evaluated.readSelectTotal +
            evaluated.readingCorrect / evaluated.readingTotal) /
            3) *
            100
        ),
        durationSeconds: elapsedSeconds,
        wordCount: evaluated.writingWordCount,
        responseText: writingSample.trim().slice(0, 2000),
        feedbackSummary: `Estimated ${evaluated.overallRange} (${evaluated.cefr}). Top focus: ${evaluated.plan.weakestSkill}.`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not complete evaluation right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustPlan = () => {
    if (!report) return;
    const cTestPct = Math.round((report.cTestCorrect / Math.max(1, report.cTestTotal)) * 100);
    const readSelectPct = Math.round(
      (report.readSelectCorrect / Math.max(1, report.readSelectTotal)) * 100
    );
    const readingPct = Math.round((report.readingCorrect / Math.max(1, report.readingTotal)) * 100);
    const updatedPlan = buildPersonalizedStudyPlan(
      goals,
      {
        literacy: report.literacy,
        comprehension: report.comprehension,
        conversation: report.conversation,
        production: report.production,
        overallMid: report.overallMid,
      },
      cTestPct,
      readSelectPct,
      readingPct,
      report.writingDetScore,
      report.plan.summary
    );
    const updatedReport = { ...report, plan: updatedPlan };
    setReport(updatedReport);
    setShowAdjuster(false);
    try {
      window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(updatedReport));
    } catch {
      // Ignore storage limits
    }
  };

  const launchTask = (targetView: AppView, targetModule?: PracticeModuleType) => {
    if (targetView === 'practice' && targetModule) {
      onStartModule(targetModule);
    } else {
      onNavigate(targetView);
    }
  };

  const handleRetake = () => {
    setReport(null);
    setCChars({});
    setSelectedWords({});
    setReadingAnswers({});
    setWritingSample('');
    setWritingTimeLeft(DIAGNOSTIC_WRITING_SECONDS);
    setTimerRunning(false);
    setErrorMessage(null);
    try {
      window.localStorage.removeItem(REPORT_STORAGE_KEY);
      window.localStorage.removeItem(CHECKS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  // --- STEPS 2 & 3: SCORE EVALUATION DASHBOARD + VIDEO STUDY PLAN ---
  if (report) {
    const primarySubscores = [
      { label: 'Literacy', value: report.literacy, bar: 'bg-[#58CC02]', text: 'text-[#2B6F00]' },
      { label: 'Comprehension', value: report.comprehension, bar: 'bg-[#FF9600]', text: 'text-[#A85200]' },
      { label: 'Production', value: report.production, bar: 'bg-[#1466A6]', text: 'text-[#0D4675]' },
      { label: 'Conversation (Est.)', value: report.conversation, bar: 'bg-slate-400', text: 'text-slate-600' },
    ];

    const allCheckKeys = report.plan.blocks.flatMap((b) => [
      `vid:${b.id}`,
      ...b.tasks.map((t) => `task:${t.id}`),
    ]);
    const doneCount = allCheckKeys.filter((k) => Boolean(checkedItems[k])).length;
    const progressPct = allCheckKeys.length ? Math.round((doneCount / allCheckKeys.length) * 100) : 0;

    return (
      <div className="space-y-8">
        {/* Step Indicator */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#2B6F00]">
            <span className="w-5 h-5 rounded-full bg-[#58CC02] text-white flex items-center justify-center">
              <Check className="w-3 h-3 stroke-[3]" />
            </span>
            Step 1 · Diagnostic Completed
          </span>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <span className="inline-flex items-center gap-1.5 text-[#A85200]">
            <span className="w-5 h-5 rounded-full bg-[#FF9600] text-white flex items-center justify-center">
              2
            </span>
            Score &amp; Diagnosis
          </span>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <span className="inline-flex items-center gap-1.5 text-[#0D4675]">
            <span className="w-5 h-5 rounded-full bg-[#1466A6] text-white flex items-center justify-center">
              3
            </span>
            Watch &amp; Learn Plan
          </span>
        </div>

        {/* STEP 2: AI SCORE EVALUATION & DIAGNOSIS DASHBOARD */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_6px_28px_rgba(15,23,42,0.06)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#58CC02] via-[#FF9600] to-[#1466A6]" aria-hidden="true" />
          <div className="p-6 sm:p-8 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <p className="text-xs font-semibold text-[#2B6F00] uppercase tracking-wider mb-1">
                  Step 2 · AI Score Evaluation &amp; Diagnosis
                </p>
                <h2
                  className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Your Diagnostic Results
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Target score: <strong className="text-slate-900 tabular-nums">{report.plan.targetScore}</strong> ·{' '}
                  {report.plan.scoreGap > 0
                    ? `${report.plan.scoreGap} points to bridge in ${report.plan.daysRemaining} days`
                    : 'Target score already within your estimated range'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors self-start cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Retake diagnostic
              </button>
            </div>

            {/* Circular Gauge + Subscores */}
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 items-center">
              <div className="flex justify-center">
                <ScoreGauge
                  score={report.overallMid}
                  rangeLabel={report.overallRange}
                  cefr={report.cefr}
                  targetScore={report.plan.targetScore}
                />
              </div>

              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {primarySubscores.map((s) => {
                    const pct = Math.min(100, Math.max(8, Math.round((s.value / 160) * 100)));
                    return (
                      <div
                        key={s.label}
                        className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200 space-y-2"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-800">{s.label}</span>
                          <span
                            className={`text-lg font-bold tabular-nums ${s.text}`}
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {s.value}
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${s.bar}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Objective Counts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                  <div className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="block text-slate-500">Read &amp; Complete</span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {report.cTestCorrect} / {report.cTestTotal}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="block text-slate-500">Read &amp; Select</span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {report.readSelectCorrect} / {report.readSelectTotal}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="block text-slate-500">Interactive Reading</span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {report.readingCorrect} / {report.readingTotal}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200">
                    <span className="block text-slate-500">Writing Sample</span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {report.writingWordCount}w · {report.writingDetScore}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {report.writingFeedback && (
              <div className="p-4 rounded-xl bg-[#EEFBE4]/60 border border-[#C5E8A7] text-sm text-slate-800 leading-relaxed">
                <span className="font-semibold text-[#2B6F00]">Writing feedback: </span>
                {report.writingFeedback}
              </div>
            )}

            {/* Strengths & Specific Weaknesses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-slate-900">Key Strengths</h3>
                <ul className="space-y-2.5">
                  {report.strengths.map((st) => (
                    <li
                      key={st}
                      className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                    >
                      <span
                        className="mt-1 w-4.5 h-4.5 rounded-full bg-[#EEFBE4] text-[#2B6F00] flex items-center justify-center shrink-0"
                        aria-hidden="true"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-slate-900">
                  Specific Weaknesses Identified
                </h3>
                <div className="space-y-3">
                  {report.weaknesses.map((wk) => (
                    <div
                      key={wk.area}
                      className="p-3.5 rounded-xl bg-[#FFF9F0] border border-[#FAD296] space-y-1"
                    >
                      <p className="text-sm font-semibold text-[#92400E]">{wk.area}</p>
                      <p className="text-xs text-slate-700 leading-relaxed">{wk.detail}</p>
                      <p className="text-xs font-medium text-[#0D4675]">How to fix: {wk.fix}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STEP 3: VISUAL STUDY PLAN WITH EMBEDDED YOUTUBE VIDEOS */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_6px_28px_rgba(15,23,42,0.06)]">
          <div className="p-6 sm:p-8 border-b border-slate-200 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#A85200] uppercase tracking-wider">
                  Step 3 · Watch &amp; Learn Study Plan (
                  {report.plan.mode === 'daily' ? 'Day-by-Day' : 'Week-by-Week'})
                </p>
                <h2
                  className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Your {report.plan.daysRemaining}-Day Video Roadmap to {report.plan.targetScore}
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl">{report.plan.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => setShowAdjuster((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:border-[#FF9600] hover:text-[#A85200] transition-colors self-start md:self-auto cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                {showAdjuster ? 'Hide adjuster' : 'Adjust schedule'}
              </button>
            </div>

            {/* Progress Bar for Videos + Tasks */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>Checklist progress (videos + practice tasks)</span>
                <span className="tabular-nums font-bold text-[#2B6F00]">
                  {doneCount} / {allCheckKeys.length} completed ({progressPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#58CC02] rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {showAdjuster && (
              <div className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                <div>
                  <label htmlFor="adj-target" className="block text-xs font-medium text-slate-600 mb-1">
                    Target score
                  </label>
                  <input
                    id="adj-target"
                    type="number"
                    min={60}
                    max={160}
                    step={5}
                    value={goals.targetScore}
                    onChange={(e) =>
                      setGoals((g) => ({
                        ...g,
                        targetScore: Math.min(160, Math.max(60, Number(e.target.value) || 120)),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="adj-days" className="block text-xs font-medium text-slate-600 mb-1">
                    Days remaining
                  </label>
                  <input
                    id="adj-days"
                    type="number"
                    min={3}
                    max={120}
                    value={goals.remainingDays}
                    onChange={(e) =>
                      setGoals((g) => ({
                        ...g,
                        remainingDays: Math.min(120, Math.max(3, Number(e.target.value) || 14)),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="adj-hours" className="block text-xs font-medium text-slate-600 mb-1">
                    Daily hours
                  </label>
                  <input
                    id="adj-hours"
                    type="number"
                    min={0.5}
                    max={4}
                    step={0.5}
                    value={goals.dailyHours}
                    onChange={(e) =>
                      setGoals((g) => ({
                        ...g,
                        dailyHours: Math.min(4, Math.max(0.5, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAdjustPlan}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#2E7D32] rounded-lg hover:bg-[#256628] transition-colors cursor-pointer"
                >
                  Update schedule
                </button>
              </div>
            )}
          </div>

          {/* Day / Week Cards with Watch & Learn Video + Checkable Tasks */}
          <div className="divide-y divide-slate-200">
            {report.plan.blocks.map((block) => {
              const video = getVideoForSkill(block.videoSkillKey);
              const vidKey = `vid:${block.id}`;
              return (
                <div key={block.id} className="p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{block.label}</h3>
                      <p className="text-sm text-slate-600 mt-0.5">{block.focus}</p>
                    </div>
                    <span
                      className="text-xs font-semibold text-[#2B6F00] bg-[#EEFBE4] border border-[#C5E8A7] px-2.5 py-1 rounded-full tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {block.totalMinutes} min / day
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
                    {/* Embedded Watch & Learn YouTube Tutorial */}
                    <DiagnosticVideoCard
                      video={video}
                      whyText={block.videoWhy}
                      watched={Boolean(checkedItems[vidKey])}
                      onToggleWatched={() => toggleCheck(vidKey)}
                    />

                    {/* Checkable Daily Practice Tasks */}
                    <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] divide-y divide-slate-200/80 overflow-hidden">
                      <div className="px-4 py-2.5 bg-white border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Practice Checklist
                      </div>
                      {block.tasks.map((task) => {
                        const tKey = `task:${task.id}`;
                        const done = Boolean(checkedItems[tKey]);
                        return (
                          <div
                            key={task.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => toggleCheck(tKey)}
                              className="flex items-start gap-3 text-left flex-1 cursor-pointer group"
                            >
                              <span
                                className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                                  done
                                    ? 'bg-[#58CC02] border-[#46A302] text-white'
                                    : 'border-slate-300 bg-white group-hover:border-[#58CC02]'
                                }`}
                                aria-hidden="true"
                              >
                                {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </span>
                              <span className="space-y-0.5">
                                <span
                                  className={`text-sm font-semibold block ${
                                    done ? 'text-slate-400 line-through' : 'text-slate-800'
                                  }`}
                                >
                                  {task.title}
                                </span>
                                <span className="text-xs text-slate-600 leading-relaxed block">
                                  {task.detail}
                                </span>
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => launchTask(task.targetView, task.targetModule)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#A85200] bg-[#FFF5E5] border border-[#FAD296] rounded-lg hover:bg-[#FDEBD0] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                            >
                              Practice
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Curated Extra Channels Footer */}
          <div className="px-6 sm:px-8 py-5 bg-[#FAFBFD] border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                More Verified DET Video Guides
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                {EXTRA_CHANNEL_SEARCH_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1466A6] hover:underline"
                  >
                    {link.label}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                launchTask(report.plan.firstTask.targetView, report.plan.firstTask.targetModule)
              }
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-[#2E7D32] border-b-[3px] border-[#1B5E20] rounded-xl hover:bg-[#256628] transition-all cursor-pointer whitespace-nowrap self-start md:self-auto"
            >
              Start first daily task
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // --- STEP 1: GOAL & TIME INPUT + AUTHENTIC DET-STYLED DIAGNOSTIC TEST ---
  const fillBlankChoice = readingAnswers['rq1'];
  const filledWord =
    typeof fillBlankChoice === 'number'
      ? DIAGNOSTIC_READING_QUESTIONS[0].options[fillBlankChoice]
      : null;

  return (
    <div className="space-y-6">
      {/* Step Header Bar */}
      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 text-[#2B6F00]">
          <span className="w-5 h-5 rounded-full bg-[#58CC02] text-white flex items-center justify-center">
            1
          </span>
          Goal &amp; Diagnostic Test
        </span>
        <span className="text-slate-300" aria-hidden="true">/</span>
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center">
            2
          </span>
          AI Score &amp; Diagnosis
        </span>
        <span className="text-slate-300" aria-hidden="true">/</span>
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center">
            3
          </span>
          Video Study Plan
        </span>
      </div>

      {/* Main White DET Diagnostic Shell */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#58CC02] via-[#89E219] to-[#FF9600]" aria-hidden="true" />

        <div className="p-6 sm:p-10 space-y-10">
          {/* Intro */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2B6F00] mb-1.5">
              Step 1 · Goal Setup &amp; Interactive DET Diagnostic
            </p>
            <h2
              className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Find Your Estimated DET Score &amp; Build a Video Plan
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Enter your target score and timeline below, then complete all 4 authentic Duolingo
              English Test tasks. Our evaluation grades your level and curates a custom roadmap
              with watchable YouTube lessons.
            </p>
          </div>

          {/* Goal & Time Inputs */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#FAFBFD] border border-slate-200 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
              Your Exam Goal &amp; Study Time
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label htmlFor="diag-target" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target DET Score (60–160)
                </label>
                <input
                  id="diag-target"
                  type="number"
                  min={60}
                  max={160}
                  step={5}
                  value={goals.targetScore}
                  onChange={(e) =>
                    setGoals((g) => ({
                      ...g,
                      targetScore: Math.min(160, Math.max(60, Number(e.target.value) || 120)),
                    }))
                  }
                  className="w-full px-4 py-2.5 text-base font-semibold bg-white border-2 border-slate-200 rounded-xl focus:border-[#58CC02] focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="diag-days" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Remaining Days Until Exam
                </label>
                <input
                  id="diag-days"
                  type="number"
                  min={3}
                  max={120}
                  value={goals.remainingDays}
                  onChange={(e) =>
                    setGoals((g) => ({
                      ...g,
                      remainingDays: Math.min(120, Math.max(3, Number(e.target.value) || 14)),
                    }))
                  }
                  className="w-full px-4 py-2.5 text-base font-semibold bg-white border-2 border-slate-200 rounded-xl focus:border-[#FF9600] focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="diag-hours" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Study Hours
                </label>
                <input
                  id="diag-hours"
                  type="number"
                  min={0.5}
                  max={4}
                  step={0.5}
                  value={goals.dailyHours}
                  onChange={(e) =>
                    setGoals((g) => ({
                      ...g,
                      dailyHours: Math.min(4, Math.max(0.5, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full px-4 py-2.5 text-base font-semibold bg-white border-2 border-slate-200 rounded-xl focus:border-[#58CC02] focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* 1. Read and Complete (Exact C-Test UI) */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  1. Read and Complete
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Type the missing letters — one character per box — to complete the paragraph.
                </p>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2B6F00] bg-[#EEFBE4] border border-[#C5E8A7] px-2.5 py-0.5 rounded-full">
                C-Test Format
              </span>
            </div>

            <div className="p-5 sm:p-7 rounded-2xl bg-white border-2 border-slate-200 shadow-[0_3px_14px_rgba(15,23,42,0.03)] text-[17px] leading-[2.6] text-slate-800">
              {DIAGNOSTIC_CTEST_SEGMENTS.map((seg, i) => {
                if (seg.kind === 'text') return <Fragment key={i}>{seg.value}</Fragment>;
                const b = seg.blank;
                return (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-[2px] mx-1 align-middle whitespace-nowrap"
                  >
                    <span
                      className="font-semibold text-slate-900 tracking-wide"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {b.prefix}
                    </span>
                    {b.suffix.split('').map((_, ci) => {
                      const key = `${b.id}:${ci}`;
                      const slotIdx = slotIndexMap[key];
                      const filled = Boolean(cChars[key]);
                      return (
                        <input
                          key={key}
                          ref={(el) => {
                            inputRefs.current[slotIdx] = el;
                          }}
                          type="text"
                          autoComplete="off"
                          spellCheck={false}
                          maxLength={1}
                          value={cChars[key] || ''}
                          onChange={(e) => handleCharChange(slotIdx, key, e.target.value)}
                          onKeyDown={(e) => handleCharKeyDown(slotIdx, key, e)}
                          aria-label={`Missing letter ${ci + 1} after ${b.prefix}`}
                          style={{ fontFamily: 'var(--font-mono)' }}
                          className={`w-[1.55rem] h-[2.05rem] text-center text-sm font-bold rounded-[6px] border-2 transition-colors focus:outline-none ${
                            filled
                              ? 'border-[#58CC02] bg-[#EEFBE4] text-[#1F5600]'
                              : 'border-slate-300 bg-[#FAFBFD] text-slate-900 focus:border-[#58CC02] focus:bg-[#EEFBE4]/60'
                          }`}
                        />
                      );
                    })}
                  </span>
                );
              })}
            </div>
          </div>

          {/* 2. Read and Select (12-word Interactive Word Grid UI) */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  2. Read and Select
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Select every real English word in the grid below. Leave plausible fake words unselected.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#A85200] tabular-nums">
                {selectedWordCount} of 12 selected
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {DIAGNOSTIC_WORDS.map((item) => {
                const active = Boolean(selectedWords[item.word]);
                return (
                  <button
                    key={item.word}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleWord(item.word)}
                    className={`min-h-[54px] px-4 py-3 rounded-xl border-2 border-b-4 text-sm sm:text-[15px] flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? 'border-[#58CC02] border-b-[#3F9400] bg-[#EEFBE4] text-[#1F5600] font-semibold shadow-xs'
                        : 'border-slate-200 border-b-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">{item.word}</span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        active ? 'bg-[#58CC02] text-white' : 'border-2 border-slate-300 bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {active && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Interactive Reading (Split-Screen / Highlight UI) */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  3. Interactive Reading
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Read the passage on the left and answer both questions on the right.
                </p>
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A85200] bg-[#FFF5E5] border border-[#FAD296] px-2.5 py-0.5 rounded-full">
                Split-Screen Format
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Left Passage Pane */}
              <div className="p-6 rounded-2xl bg-[#FAFBFD] border-2 border-slate-200 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Reading Passage
                  </span>
                  <p className="text-base leading-[1.85] text-slate-800">
                    {DIAGNOSTIC_READING_PASSAGE_BEFORE}
                    <span
                      className={`inline-block px-2.5 py-0.5 mx-0.5 rounded-md font-semibold border-b-2 transition-colors ${
                        filledWord
                          ? 'bg-[#EEFBE4] text-[#1F5600] border-[#58CC02]'
                          : 'bg-[#FFF5E5] text-[#A85200] border-[#FF9600]'
                      }`}
                    >
                      {filledWord || '________'}
                    </span>
                    {DIAGNOSTIC_READING_PASSAGE_AFTER}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Tip: Watch contrast markers like <strong className="text-slate-700">Although</strong> and{' '}
                  <strong className="text-slate-700">While</strong> to pick the best fit.
                </p>
              </div>

              {/* Right Radio-Button MCQs Pane */}
              <div className="space-y-5">
                {DIAGNOSTIC_READING_QUESTIONS.map((q, qIdx) => (
                  <fieldset
                    key={q.id}
                    className="p-5 rounded-2xl bg-white border-2 border-slate-200 space-y-3"
                  >
                    <legend className="text-xs font-bold uppercase tracking-wider text-[#A85200] px-1">
                      Question {qIdx + 1} · {q.promptLabel}
                    </legend>
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {q.question}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const checked = readingAnswers[q.id] === oIdx;
                        return (
                          <label
                            key={opt}
                            className={`flex items-start gap-3 px-3.5 py-2.5 rounded-xl border-2 text-xs sm:text-sm leading-snug cursor-pointer transition-all ${
                              checked
                                ? 'border-[#58CC02] bg-[#EEFBE4]/70 text-[#1F5600] font-medium'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={checked}
                              onChange={() =>
                                setReadingAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                              }
                              className="mt-0.5 accent-[#2E7D32] w-4 h-4 shrink-0"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Writing Sample (DET Editor UI with 3-min timer + spellcheck=false) */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  4. Writing Sample
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Browser spellcheck is disabled to measure your natural spelling accuracy.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-sm font-bold tabular-nums ${
                    writingTimeLeft <= 30
                      ? 'border-[#EA580C] bg-[#FFF4ED] text-[#C2410C]'
                      : 'border-[#FAD296] bg-[#FFF5E5] text-[#A85200]'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                  aria-live="polite"
                >
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  {formatTimer(writingTimeLeft)}
                </div>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  aria-label={timerRunning ? 'Pause timer' : 'Start 3 minute timer'}
                  className="p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-3.5 bg-[#FAFBFD] border-b border-slate-200 text-sm font-medium text-slate-800">
                {DIAGNOSTIC_WRITING_PROMPT}
              </div>
              <div className="p-4 sm:p-5 space-y-2.5">
                <textarea
                  rows={5}
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="off"
                  maxLength={2500}
                  value={writingSample}
                  onFocus={() => {
                    if (!timerRunning && writingTimeLeft === DIAGNOSTIC_WRITING_SECONDS) {
                      setTimerRunning(true);
                    }
                  }}
                  onChange={(e) => {
                    setWritingSample(e.target.value);
                    if (!timerRunning && writingTimeLeft > 0) {
                      setTimerRunning(true);
                    }
                  }}
                  placeholder="Write your response naturally here (spellcheck is off)..."
                  className="w-full px-4 py-3 text-sm sm:text-base text-slate-900 leading-relaxed bg-[#FAFBFD] border-2 border-slate-200 rounded-xl focus:border-[#58CC02] focus:bg-white focus:outline-none resize-y"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Spellcheck: Off (authentic DET conditions)</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      liveWritingWords >= 50 ? 'text-[#2B6F00]' : 'text-slate-600'
                    }`}
                  >
                    {liveWritingWords} {liveWritingWords === 1 ? 'word' : 'words'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 text-sm text-red-900 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Submit Bar */}
        <div className="px-6 sm:px-10 py-5 bg-[#FAFBFD] border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs text-slate-600">
            Generates your AI score gauge, weakness diagnosis, and personalized video study plan.
          </span>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center gap-2 px-7 py-3 text-sm font-bold text-white bg-[#2E7D32] border-b-[3px] border-[#1B5E20] rounded-xl hover:bg-[#256628] disabled:opacity-60 disabled:cursor-not-allowed active:translate-y-[1px] transition-all cursor-pointer whitespace-nowrap"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Analyzing your level…
              </>
            ) : (
              <>
                Submit &amp; Analyze My Level
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
