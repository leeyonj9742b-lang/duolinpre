import { useEffect, useState } from 'react';
import { ArrowRight, Check, Volume2, X } from 'lucide-react';
import { LISTEN_TYPE_ITEMS } from '../../data/detContent';
import { gradeDictation } from '../../lib/scoring';
import { ExamFrame } from '../ExamFrame';
import type { DictationResult, SessionSubmitPayload } from '../../types';

interface ListenTypeModuleProps {
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  embeddedIndex?: number;
  onCompleteEmbedded?: (result: { detScore: number; accuracyPct: number; durationSeconds: number }) => void;
}

const MAX_PLAYS = 3;
const QUESTION_SECONDS = 60;

export function ListenTypeModule({
  onSaveSession,
  embeddedIndex,
  onCompleteEmbedded,
}: ListenTypeModuleProps) {
  const [index, setIndex] = useState(embeddedIndex ?? 0);
  const item = LISTEN_TYPE_ITEMS[index];

  const [typed, setTyped] = useState('');
  const [playsUsed, setPlaysUsed] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SECONDS);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [result, setResult] = useState<DictationResult | null>(null);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (result) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [result, index]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playSentence = (rate: number) => {
    if (!speechSupported || playsUsed >= MAX_PLAYS) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(item.sentence);
    utterance.lang = 'en-US';
    utterance.rate = rate;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setPlaysUsed((p) => p + 1);
    window.speechSynthesis.speak(utterance);
  };

  const handleSubmit = async () => {
    if (result || !typed.trim()) return;
    const graded = gradeDictation(item.sentence, typed);
    setResult(graded);
    const durationSeconds = Math.max(1, Math.min(300, Math.round((Date.now() - startedAt) / 1000)));

    if (onCompleteEmbedded) {
      onCompleteEmbedded({
        detScore: graded.detScore,
        accuracyPct: graded.accuracyPct,
        durationSeconds,
      });
      return;
    }

    await onSaveSession({
      moduleType: 'listen_type',
      promptId: item.id,
      promptTitle: `Listen & Type: ${item.title}`,
      detScore: graded.detScore,
      accuracyPct: graded.accuracyPct,
      durationSeconds,
      wordCount: graded.expectedCount,
      responseText: typed.trim(),
      feedbackSummary: `Matched ${graded.correctCount} of ${graded.expectedCount} words (${graded.accuracyPct}%).`,
    });
    setSavedNotice(true);
  };

  const handleNext = () => {
    if (speechSupported) window.speechSynthesis.cancel();
    const nextIdx = (index + 1) % LISTEN_TYPE_ITEMS.length;
    setIndex(nextIdx);
    setTyped('');
    setPlaysUsed(0);
    setSecondsLeft(QUESTION_SECONDS);
    setResult(null);
    setSavedNotice(false);
    setStartedAt(Date.now());
  };

  return (
    <ExamFrame
      title="Type the statement that you hear"
      subtitle={`${item.level} · Listen carefully and type exactly what is spoken.`}
      secondsLeft={secondsLeft}
      totalSeconds={QUESTION_SECONDS}
      metaLabel={
        embeddedIndex !== undefined
          ? item.level
          : `Item ${index + 1} / ${LISTEN_TYPE_ITEMS.length}`
      }
      footerLeft={
        result ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold text-slate-900 tabular-nums">
              {result.correctCount} / {result.expectedCount} words matched ({result.accuracyPct}%)
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span
              className="font-semibold text-[#1466A6] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Est. DET {result.detScore}
            </span>
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-700">· Saved</span>
            )}
          </div>
        ) : (
          <span className="text-xs text-slate-500 tabular-nums">
            Number of replays left: {MAX_PLAYS - playsUsed}
          </span>
        )
      }
      footerRight={
        !result ? (
          <button
            type="button"
            disabled={!typed.trim()}
            onClick={handleSubmit}
            className="px-7 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] disabled:bg-slate-300 disabled:border-slate-400 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
          >
            {onCompleteEmbedded ? 'Next' : 'Submit'}
          </button>
        ) : !onCompleteEmbedded ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] transition-all whitespace-nowrap cursor-pointer"
          >
            Next sentence
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null
      }
    >
      <div className="max-w-2xl mx-auto flex flex-col items-center gap-6">
        {/* Authentic DET-style big centered circular speaker button */}
        <div className="flex flex-col items-center gap-3 py-2">
          <button
            type="button"
            disabled={!speechSupported || playsUsed >= MAX_PLAYS}
            onClick={() => playSentence(0.95)}
            aria-label="Play spoken sentence"
            className={`w-24 h-24 rounded-full flex items-center justify-center text-white bg-[#1466A6] border-b-[5px] border-[#0D4675] hover:bg-[#0F5287] active:translate-y-[2px] disabled:bg-slate-300 disabled:border-slate-400 disabled:cursor-not-allowed transition-all cursor-pointer ${
              isSpeaking ? 'scale-105 ring-8 ring-[#1466A6]/20' : ''
            }`}
          >
            <Volume2 className="w-10 h-10" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="font-medium tabular-nums">
              {MAX_PLAYS - playsUsed} replays remaining
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <button
              type="button"
              disabled={!speechSupported || playsUsed >= MAX_PLAYS}
              onClick={() => playSentence(0.75)}
              className="font-medium text-[#1466A6] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer"
            >
              Play slower (0.75x)
            </button>
          </div>

          {!speechSupported && (
            <p className="text-xs text-amber-800 text-center max-w-md">
              Speech playback is unavailable in this browser. Read prompt: “{item.sentence}”
            </p>
          )}
        </div>

        {/* Wide clean dictation input */}
        <div className="w-full">
          <label htmlFor="dictation-input" className="sr-only">
            Your transcription
          </label>
          <textarea
            id="dictation-input"
            rows={4}
            value={typed}
            disabled={Boolean(result)}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Your response..."
            className="w-full px-5 py-4 text-base sm:text-lg text-slate-900 bg-white border-2 border-slate-200 rounded-xl focus:border-[#1466A6] focus:ring-0 disabled:bg-slate-50 resize-none"
          />
        </div>

        {result && (
          <div className="w-full pt-5 border-t border-slate-200 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Word-by-word comparison</p>
              <div className="flex flex-wrap gap-2 text-sm leading-relaxed">
                {result.tokens.map((tok, i) => {
                  if (tok.status === 'correct') {
                    return (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        {tok.word}
                      </span>
                    );
                  }
                  if (tok.status === 'wrong') {
                    return (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-900 border border-red-200"
                      >
                        <X className="w-3.5 h-3.5 text-red-700" aria-hidden="true" />
                        <span className="line-through opacity-75">{tok.word}</span>
                        <span className="font-semibold">{tok.expected}</span>
                      </span>
                    );
                  }
                  if (tok.status === 'missing') {
                    return (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200"
                      >
                        Missing: {tok.word}
                      </span>
                    );
                  }
                  return (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 line-through"
                    >
                      {tok.word}
                    </span>
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-slate-600">
              <strong className="text-slate-900 font-semibold">Focus tip:</strong> {item.focusNote}
            </p>
          </div>
        )}
      </div>
    </ExamFrame>
  );
}
