import { useEffect, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { READ_SELECT_SETS } from '../../data/detContent';
import { accuracyToDetScore } from '../../lib/scoring';
import { ExamFrame } from '../ExamFrame';
import type { SessionSubmitPayload } from '../../types';

interface ReadSelectModuleProps {
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  embeddedSetIndex?: number;
  onCompleteEmbedded?: (result: { detScore: number; accuracyPct: number; durationSeconds: number }) => void;
}

export function ReadSelectModule({
  onSaveSession,
  embeddedSetIndex,
  onCompleteEmbedded,
}: ReadSelectModuleProps) {
  const [setIndex, setSetIndex] = useState(embeddedSetIndex ?? 0);
  const [viewMode, setViewMode] = useState<'grid' | 'card'>('grid');
  const currentSet = READ_SELECT_SETS[setIndex];

  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [cardIdx, setCardIdx] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(currentSet.timeLimitSeconds);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (submitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [submitted, setIndex]);

  const handleSwitchSet = (idx: number) => {
    setSetIndex(idx);
    setSelected({});
    setCardIdx(0);
    setSubmitted(false);
    setSavedNotice(false);
    setSecondsLeft(READ_SELECT_SETS[idx].timeLimitSeconds);
    setStartedAt(Date.now());
  };

  const toggleWord = (wordText: string) => {
    if (submitted) return;
    setSelected((prev) => ({ ...prev, [wordText]: !prev[wordText] }));
  };

  const correctCount = currentSet.words.reduce((acc, item) => {
    const picked = Boolean(selected[item.text]);
    return acc + (picked === item.isReal ? 1 : 0);
  }, 0);

  const accuracyPct = Math.round((correctCount / currentSet.words.length) * 100);
  const detScore = accuracyToDetScore(accuracyPct);
  const selectedCount = Object.values(selected).filter(Boolean).length;

  const finalize = async (nextSelected: Record<string, boolean>) => {
    if (submitted) return;
    setSubmitted(true);
    const computedCorrect = currentSet.words.reduce((acc, item) => {
      const picked = Boolean(nextSelected[item.text]);
      return acc + (picked === item.isReal ? 1 : 0);
    }, 0);
    const pct = Math.round((computedCorrect / currentSet.words.length) * 100);
    const score = accuracyToDetScore(pct);
    const durationSeconds = Math.max(
      1,
      Math.min(currentSet.timeLimitSeconds, Math.round((Date.now() - startedAt) / 1000))
    );

    if (onCompleteEmbedded) {
      onCompleteEmbedded({ detScore: score, accuracyPct: pct, durationSeconds });
      return;
    }

    await onSaveSession({
      moduleType: 'read_select',
      promptId: currentSet.id,
      promptTitle: currentSet.title,
      detScore: score,
      accuracyPct: pct,
      durationSeconds,
      wordCount: Object.values(nextSelected).filter(Boolean).length,
      responseText: Object.keys(nextSelected)
        .filter((k) => nextSelected[k])
        .join(', '),
      feedbackSummary: `Identified ${computedCorrect} of ${currentSet.words.length} words accurately (${pct}%).`,
    });
    setSavedNotice(true);
  };

  const handleCardAnswer = (isRealPick: boolean) => {
    const word = currentSet.words[cardIdx];
    const nextSelected = { ...selected, [word.text]: isRealPick };
    setSelected(nextSelected);
    if (cardIdx < currentSet.words.length - 1) {
      setCardIdx((i) => i + 1);
    } else {
      void finalize(nextSelected);
    }
  };

  const currentCardWord = currentSet.words[cardIdx];

  return (
    <div className="space-y-5">
      {embeddedSetIndex === undefined && (
        <div className="max-w-[960px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            {READ_SELECT_SETS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSwitchSet(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  idx === setIndex
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Set {idx + 1} · {s.level}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setViewMode('grid');
                setCardIdx(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Word grid
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('card');
                setCardIdx(0);
                setSelected({});
                setSubmitted(false);
                setSecondsLeft(currentSet.timeLimitSeconds);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'card'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Yes / No mode
            </button>
          </div>
        </div>
      )}

      <ExamFrame
        title={
          viewMode === 'card' && !submitted
            ? 'Is this a real English word?'
            : 'Select the real English words in this list'
        }
        subtitle={
          viewMode === 'card' && !submitted
            ? `Word ${cardIdx + 1} of ${currentSet.words.length} · Watch closely for subtle spelling traps.`
            : `${currentSet.title} · ${currentSet.level}`
        }
        secondsLeft={secondsLeft}
        totalSeconds={currentSet.timeLimitSeconds}
        metaLabel={
          viewMode === 'card' && !submitted
            ? `${cardIdx + 1} / ${currentSet.words.length}`
            : `${selectedCount} selected`
        }
        footerLeft={
          submitted ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-semibold text-slate-900 tabular-nums">
                {correctCount} / {currentSet.words.length} accurate ({accuracyPct}%)
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span
                className="font-semibold text-[#1466A6] tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Est. DET {detScore}
              </span>
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-700">· Saved</span>
              )}
            </div>
          ) : (
            <span className="text-xs text-slate-500">
              {viewMode === 'card'
                ? 'Choose Yes for a real English word, or No for a pseudo-word.'
                : 'Click every valid English word. Leave misspelled words unselected.'}
            </span>
          )
        }
        footerRight={
          !submitted ? (
            viewMode === 'grid' ? (
              <button
                type="button"
                onClick={() => void finalize(selected)}
                className="px-7 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] active:translate-y-[1px] active:border-b transition-all whitespace-nowrap cursor-pointer"
              >
                {onCompleteEmbedded ? 'Next' : 'Submit'}
              </button>
            ) : null
          ) : !onCompleteEmbedded ? (
            <button
              type="button"
              onClick={() => handleSwitchSet((setIndex + 1) % READ_SELECT_SETS.length)}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] transition-all whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Next set
            </button>
          ) : null
        }
      >
        {viewMode === 'card' && !submitted ? (
          <div className="py-6 sm:py-10 flex flex-col items-center gap-10">
            <p
              className="text-4xl sm:text-5xl font-semibold text-slate-900 tracking-tight text-center"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {currentCardWord.text}
            </p>

            <div className="flex items-center gap-4 w-full max-w-sm">
              <button
                type="button"
                onClick={() => handleCardAnswer(false)}
                className="flex-1 py-3.5 px-6 text-base font-semibold text-slate-700 bg-white border-2 border-slate-200 border-b-4 rounded-xl hover:bg-slate-50 active:translate-y-[1px] transition-all cursor-pointer"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => handleCardAnswer(true)}
                className="flex-1 py-3.5 px-6 text-base font-semibold text-[#1466A6] bg-[#EAF4FC] border-2 border-[#1466A6]/40 border-b-4 border-b-[#1466A6] rounded-xl hover:bg-[#DCEDF9] active:translate-y-[1px] transition-all cursor-pointer"
              >
                Yes
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-w-3xl mx-auto">
            {currentSet.words.map((item) => {
              const picked = Boolean(selected[item.text]);
              const isCorrectPick = submitted && picked === item.isReal;
              const isWrongPick = submitted && picked !== item.isReal;

              let classes =
                'border-slate-200 border-b-slate-300 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300';
              if (!submitted && picked) {
                classes =
                  'border-[#1466A6] border-b-[#0D4675] bg-[#EAF4FC] text-[#0D4675] font-semibold';
              } else if (isCorrectPick) {
                classes = 'border-emerald-300 border-b-emerald-500 bg-emerald-50 text-emerald-900';
              } else if (isWrongPick) {
                classes = 'border-red-300 border-b-red-500 bg-red-50 text-red-900';
              }

              return (
                <button
                  key={item.text}
                  type="button"
                  disabled={submitted}
                  onClick={() => toggleWord(item.text)}
                  className={`min-h-[54px] px-4 py-3 rounded-xl border-2 border-b-4 text-sm sm:text-base font-medium flex items-center justify-center gap-2 transition-all active:translate-y-[1px] cursor-pointer disabled:cursor-default disabled:active:translate-y-0 ${classes}`}
                >
                  <span className="truncate">{item.text}</span>
                  {submitted && isCorrectPick && (
                    <Check className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  )}
                  {submitted && isWrongPick && (
                    <X className="w-4 h-4 shrink-0 text-red-700" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {submitted && !onCompleteEmbedded && (
          <div className="mt-8 pt-6 border-t border-slate-200 max-w-3xl mx-auto">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Answer explanations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
              {currentSet.words.map((w) => {
                const picked = Boolean(selected[w.text]);
                const correct = picked === w.isReal;
                return (
                  <div
                    key={w.text}
                    className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-100 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{w.text}</span>
                      <span className="text-slate-500 text-xs ml-2">
                        {w.isReal ? 'Real word' : 'Pseudo-word'}
                      </span>
                      <p className="text-xs text-slate-600 mt-0.5">{w.note}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        correct ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {correct ? 'Correct' : picked ? 'False pick' : 'Missed'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </ExamFrame>
    </div>
  );
}
