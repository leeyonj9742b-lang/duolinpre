import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, RotateCcw } from 'lucide-react';
import { FILL_BLANK_PASSAGES } from '../../data/detContent';
import { accuracyToDetScore } from '../../lib/scoring';
import { ExamFrame } from '../ExamFrame';
import type { SessionSubmitPayload } from '../../types';

interface FillBlanksModuleProps {
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  embeddedPassageIndex?: number;
  onCompleteEmbedded?: (result: { detScore: number; accuracyPct: number; durationSeconds: number }) => void;
}

export function FillBlanksModule({
  onSaveSession,
  embeddedPassageIndex,
  onCompleteEmbedded,
}: FillBlanksModuleProps) {
  const [passageIndex, setPassageIndex] = useState(embeddedPassageIndex ?? 0);
  const passage = FILL_BLANK_PASSAGES[passageIndex];

  // Store individual characters keyed by `${segmentIndex}:${charIndex}`
  const [chars, setChars] = useState<Record<string, string>>({});
  const [showHints, setShowHints] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(passage.timeLimitSeconds);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [savedNotice, setSavedNotice] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Flatten ordered blank character slots for seamless DET-style auto-advance & backspace navigation
  const orderedSlots = useMemo(() => {
    const list: Array<{ segIdx: number; charIdx: number; key: string; expected: string }> = [];
    passage.segments.forEach((seg, segIdx) => {
      if (seg.kind === 'blank') {
        seg.answerSuffix.split('').forEach((ch, charIdx) => {
          list.push({
            segIdx,
            charIdx,
            key: `${segIdx}:${charIdx}`,
            expected: ch.toLowerCase(),
          });
        });
      }
    });
    return list;
  }, [passage]);

  const slotIndexMap = useMemo(() => {
    const map: Record<string, number> = {};
    orderedSlots.forEach((s, i) => {
      map[s.key] = i;
    });
    return map;
  }, [orderedSlots]);

  const blankIndices = useMemo(
    () =>
      passage.segments
        .map((seg, idx) => (seg.kind === 'blank' ? idx : -1))
        .filter((i) => i >= 0),
    [passage]
  );

  useEffect(() => {
    if (submitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [submitted, passageIndex]);

  const handleSwitchPassage = (idx: number) => {
    setPassageIndex(idx);
    setChars({});
    setShowHints(false);
    setSubmitted(false);
    setSavedNotice(false);
    setSecondsLeft(FILL_BLANK_PASSAGES[idx].timeLimitSeconds);
    setStartedAt(Date.now());
    inputRefs.current = [];
  };

  const getWordValue = (segIdx: number, len: number): string => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += chars[`${segIdx}:${i}`] || '';
    }
    return out;
  };

  const correctCount = blankIndices.reduce((acc, idx) => {
    const seg = passage.segments[idx];
    if (seg.kind !== 'blank') return acc;
    const userVal = getWordValue(idx, seg.answerSuffix.length).toLowerCase();
    return acc + (userVal === seg.answerSuffix.toLowerCase() ? 1 : 0);
  }, 0);

  const accuracyPct = Math.round((correctCount / blankIndices.length) * 100);
  const detScore = accuracyToDetScore(accuracyPct);

  const handleCharChange = (slotIdx: number, key: string, raw: string) => {
    const letter = raw.replace(/[^a-zA-Z]/g, '').slice(-1).toLowerCase();
    setChars((prev) => ({ ...prev, [key]: letter }));
    if (letter && slotIdx + 1 < orderedSlots.length) {
      inputRefs.current[slotIdx + 1]?.focus();
    }
  };

  const handleKeyDown = (
    slotIdx: number,
    key: string,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace') {
      if (chars[key]) {
        e.preventDefault();
        setChars((prev) => ({ ...prev, [key]: '' }));
      } else if (slotIdx > 0) {
        e.preventDefault();
        const prevSlot = orderedSlots[slotIdx - 1];
        setChars((prev) => ({ ...prev, [prevSlot.key]: '' }));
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

  const handleSubmit = async () => {
    if (submitted) return;
    setSubmitted(true);
    const durationSeconds = Math.max(
      1,
      Math.min(passage.timeLimitSeconds, Math.round((Date.now() - startedAt) / 1000))
    );

    if (onCompleteEmbedded) {
      onCompleteEmbedded({ detScore, accuracyPct, durationSeconds });
      return;
    }

    await onSaveSession({
      moduleType: 'fill_blanks',
      promptId: passage.id,
      promptTitle: passage.title,
      detScore,
      accuracyPct,
      durationSeconds,
      wordCount: blankIndices.length,
      responseText: blankIndices
        .map((idx) => {
          const seg = passage.segments[idx];
          if (seg.kind !== 'blank') return '';
          return `${seg.prefix}${getWordValue(idx, seg.answerSuffix.length)}`;
        })
        .join(', '),
      feedbackSummary: `Completed ${correctCount} of ${blankIndices.length} C-test blanks accurately (${accuracyPct}%).`,
    });
    setSavedNotice(true);
  };

  return (
    <div className="space-y-5">
      {embeddedPassageIndex === undefined && (
        <div className="max-w-[960px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            {FILL_BLANK_PASSAGES.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSwitchPassage(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  idx === passageIndex
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {idx + 1}. {p.topic.split('&')[0].trim()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowHints((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1466A6] hover:text-[#0F5287] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            {showHints ? 'Hide hints' : 'Show meaning hints'}
          </button>
        </div>
      )}

      <ExamFrame
        title="Type the missing letters to complete the text below"
        subtitle={`${passage.title} · ${passage.topic} · ${passage.level}`}
        secondsLeft={secondsLeft}
        totalSeconds={passage.timeLimitSeconds}
        metaLabel={`${blankIndices.length} words`}
        footerLeft={
          submitted ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-semibold text-slate-900 tabular-nums">
                {correctCount} / {blankIndices.length} words accurate ({accuracyPct}%)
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
              One letter per box — typing automatically advances to the next square.
            </span>
          )
        }
        footerRight={
          !submitted ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-7 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] active:translate-y-[1px] active:border-b transition-all whitespace-nowrap cursor-pointer"
            >
              {onCompleteEmbedded ? 'Next' : 'Submit'}
            </button>
          ) : !onCompleteEmbedded ? (
            <button
              type="button"
              onClick={() => handleSwitchPassage((passageIndex + 1) % FILL_BLANK_PASSAGES.length)}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] transition-all whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Next passage
            </button>
          ) : null
        }
      >
        {/* Authentic DET-style framed reading passage with single-letter blank boxes */}
        <div className="max-w-3xl mx-auto p-6 sm:p-8 rounded-xl bg-[#FAFBFD] border border-slate-200 text-base sm:text-lg leading-[2.45] text-slate-800">
          {passage.segments.map((seg, segIdx) => {
            if (seg.kind === 'text') {
              return <Fragment key={segIdx}>{seg.value}</Fragment>;
            }

            return (
              <span
                key={segIdx}
                className="inline-flex items-center gap-[2px] mx-1 align-middle whitespace-nowrap"
              >
                <span
                  className="font-semibold text-slate-900 tracking-wide"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {seg.prefix}
                </span>
                {seg.answerSuffix.split('').map((expectedChar, charIdx) => {
                  const key = `${segIdx}:${charIdx}`;
                  const slotIdx = slotIndexMap[key];
                  const val = chars[key] || '';
                  const isCorrect =
                    submitted && val.toLowerCase() === expectedChar.toLowerCase();
                  const isWrong = submitted && !isCorrect;

                  return (
                    <input
                      key={key}
                      ref={(el) => {
                        inputRefs.current[slotIdx] = el;
                      }}
                      type="text"
                      inputMode="text"
                      autoComplete="off"
                      spellCheck={false}
                      disabled={submitted}
                      maxLength={1}
                      value={val}
                      onChange={(e) => handleCharChange(slotIdx, key, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(slotIdx, key, e)}
                      aria-label={`Letter ${charIdx + 1} after ${seg.prefix}`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                      className={`w-[1.6rem] h-[2.05rem] text-center text-sm sm:text-base font-semibold rounded-[5px] border transition-colors focus:outline-none ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : isWrong
                            ? 'border-red-500 bg-red-50 text-red-900'
                            : 'border-slate-300 bg-white text-[#0D4675] focus:border-[#1466A6] focus:bg-[#EAF4FC] focus:ring-2 focus:ring-[#1466A6]/20'
                      }`}
                    />
                  );
                })}
              </span>
            );
          })}
        </div>

        {showHints && !submitted && (
          <div className="mt-6 max-w-3xl mx-auto p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-slate-700 mb-2">Meaning clues</p>
            <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-slate-600">
              {blankIndices.map((idx, order) => {
                const seg = passage.segments[idx];
                if (seg.kind !== 'blank') return null;
                return (
                  <span key={idx}>
                    <strong className="text-slate-900 font-semibold">
                      {order + 1}. {seg.prefix}…
                    </strong>{' '}
                    ({seg.hint})
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {submitted && !onCompleteEmbedded && (
          <div className="mt-8 pt-6 border-t border-slate-200 max-w-3xl mx-auto">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Completed vocabulary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {blankIndices.map((idx) => {
                const seg = passage.segments[idx];
                if (seg.kind !== 'blank') return null;
                const typed = getWordValue(idx, seg.answerSuffix.length);
                const ok = typed.toLowerCase() === seg.answerSuffix.toLowerCase();
                return (
                  <div key={idx} className="py-2 border-b border-slate-100 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{seg.fullWord}</span>
                      <span
                        className={`text-xs font-semibold ${
                          ok ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {ok ? 'Correct' : typed ? `${seg.prefix}${typed}` : 'Blank'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{seg.hint}</p>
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
