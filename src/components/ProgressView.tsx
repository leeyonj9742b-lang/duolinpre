import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { VOCAB_WORDS } from '../data/detContent';
import { formatDuration, formatModuleLabel } from '../lib/scoring';
import type { PracticeSessionRecord, UserProfile } from '../types';

interface ProgressViewProps {
  userSignedIn: boolean;
  onSignIn: () => void;
  profile: UserProfile | null;
  sessions: PracticeSessionRecord[];
  masteredWordsCount: number;
  onUpdateGoals: (updates: {
    displayName: string;
    targetScore: number;
    dailyGoalMinutes: number;
  }) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

export function ProgressView({
  userSignedIn,
  onSignIn,
  profile,
  sessions,
  masteredWordsCount,
  onUpdateGoals,
  onDeleteSession,
}: ProgressViewProps) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile?.displayName || '');
  const [targetInput, setTargetInput] = useState(profile?.targetScore || 120);
  const [goalInput, setGoalInput] = useState(profile?.dailyGoalMinutes || 25);
  const [savedFlag, setSavedFlag] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!userSignedIn || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center space-y-5">
          <h1
            className="text-3xl font-semibold text-slate-900 tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Track your Duolingo English Test progress
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto">
            Sign in with Google to save your practice attempts, personal vocabulary notes,
            daily streak, and estimated Literacy, Comprehension, Conversation, and Production scores.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  const subscores = [
    { label: 'Literacy', value: profile.estimatedLiteracy },
    { label: 'Comprehension', value: profile.estimatedComprehension },
    { label: 'Conversation', value: profile.estimatedConversation },
    { label: 'Production', value: profile.estimatedProduction },
  ];

  const gapToTarget = profile.targetScore - profile.estimatedOverall;

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateGoals({
      displayName: nameInput,
      targetScore: targetInput,
      dailyGoalMinutes: goalInput,
    });
    setEditing(false);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 3000);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-[#1466A6] mb-1">
            Readiness Dashboard · {profile.displayName}
          </p>
          <h1
            className="text-3xl font-semibold tracking-tight text-slate-900"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your Score &amp; Study History
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setNameInput(profile.displayName);
            setTargetInput(profile.targetScore);
            setGoalInput(profile.dailyGoalMinutes);
            setEditing((v) => !v);
          }}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-[#1466A6] hover:text-[#1466A6] transition-colors self-start sm:self-auto cursor-pointer"
        >
          {editing ? 'Cancel editing' : 'Edit study goal'}
        </button>
      </div>

      {savedFlag && (
        <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
          <Check className="w-4 h-4" aria-hidden="true" />
          Study preferences updated.
        </p>
      )}

      {editing && (
        <form
          onSubmit={handleSavePrefs}
          className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label htmlFor="pref-name" className="block text-xs font-medium text-slate-600 mb-1">
              Display name
            </label>
            <input
              id="pref-name"
              type="text"
              required
              maxLength={80}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#1466A6] focus:ring-0"
            />
          </div>
          <div>
            <label htmlFor="pref-target" className="block text-xs font-medium text-slate-600 mb-1">
              Target DET score (60–160)
            </label>
            <input
              id="pref-target"
              type="number"
              min={60}
              max={160}
              step={5}
              value={targetInput}
              onChange={(e) => setTargetInput(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#1466A6] focus:ring-0 tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pref-minutes" className="block text-xs font-medium text-slate-600 mb-1">
              Daily goal (minutes)
            </label>
            <input
              id="pref-minutes"
              type="number"
              min={10}
              max={180}
              value={goalInput}
              onChange={(e) => setGoalInput(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#1466A6] focus:ring-0 tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
          >
            Save changes
          </button>
        </form>
      )}

      {/* Top Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-b border-slate-200 pb-8">
        <div>
          <p className="text-xs text-slate-500">Estimated Overall</p>
          <p
            className="text-4xl font-semibold text-[#1466A6] tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {profile.estimatedOverall}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Target {profile.targetScore} · {gapToTarget > 0 ? `${gapToTarget} pts to go` : 'Target reached'}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Words Mastered</p>
          <p className="text-4xl font-semibold text-slate-900 tabular-nums mt-1">
            {masteredWordsCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            of {VOCAB_WORDS.length} core words
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Practice Streak</p>
          <p className="text-4xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.streakDays}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {profile.dailyGoalMinutes} min daily goal
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Completed Sessions</p>
          <p className="text-4xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.totalSessions}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {profile.totalMinutesPracticed} min total
          </p>
        </div>
      </div>

      {/* Subscores Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6">
          Subscore Estimates (10–160 Scale)
        </h2>
        <div className="space-y-5">
          {subscores.map((item) => {
            const pct = Math.min(100, Math.max(5, Math.round((item.value / 160) * 100)));
            const targetPct = Math.min(100, Math.round((profile.targetScore / 160) * 100));
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span
                    className="font-semibold text-slate-900 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {item.value}
                  </span>
                </div>
                <div className="relative h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1466A6] rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-500/60"
                    style={{ left: `${targetPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-slate-500 mt-4">
          Vertical marker shows your target score ({profile.targetScore}).
        </p>
      </div>

      {/* Session Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent Practice Sessions</h2>
          <span className="text-xs text-slate-500 tabular-nums">{sessions.length} recorded</span>
        </div>

        {sessions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No completed sessions yet. Finish any reading, listening, writing, speaking, or vocabulary drill to see it recorded here.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {sessions.map((s) => {
              const isOpen = expandedId === s.sessionId;
              const dateLabel = s.createdAtIso
                ? new Date(s.createdAtIso).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Just now';

              return (
                <div key={s.sessionId} className="px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : s.sessionId)}
                      className="text-left flex-1 min-w-[200px] cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 hover:text-[#1466A6] transition-colors">
                        {s.promptTitle}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatModuleLabel(s.moduleType)} · {dateLabel} · {formatDuration(s.durationSeconds)} · {s.accuracyPct}%
                      </p>
                    </button>

                    <div className="flex items-center gap-4 shrink-0">
                      <span
                        className="text-base font-semibold text-[#1466A6] tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {s.detScore}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.sessionId)}
                        className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors cursor-pointer"
                        aria-label={`Delete session ${s.promptTitle}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                      <p>{s.feedbackSummary}</p>
                      {s.responseText && (
                        <div className="p-3 rounded-lg bg-[#F7F9FB] text-slate-700 leading-relaxed">
                          {s.responseText}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
