import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { PHOTO_PROMPTS } from '../../data/detContent';
import { analyzeWrittenResponse } from '../../lib/scoring';
import { ExamFrame } from '../ExamFrame';
import { SafeImage } from '../SafeImage';
import type { SessionSubmitPayload, WritingAnalysis } from '../../types';

interface WritePhotoModuleProps {
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  embeddedPromptIndex?: number;
  onCompleteEmbedded?: (result: {
    detScore: number;
    accuracyPct: number;
    durationSeconds: number;
    wordCount: number;
    responseText: string;
  }) => void;
}

const WRITING_SECONDS = 60;

export function WritePhotoModule({
  onSaveSession,
  embeddedPromptIndex,
  onCompleteEmbedded,
}: WritePhotoModuleProps) {
  const [promptIndex, setPromptIndex] = useState(embeddedPromptIndex ?? 0);
  const prompt = PHOTO_PROMPTS[promptIndex];

  const [text, setText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(WRITING_SECONDS);
  const [started, setStarted] = useState(false);
  const [analysis, setAnalysis] = useState<WritingAnalysis | null>(null);
  const [showSample, setShowSample] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const liveWordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  useEffect(() => {
    if (!started || analysis) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, analysis]);

  const handleSelectPrompt = (idx: number) => {
    setPromptIndex(idx);
    setText('');
    setSecondsLeft(WRITING_SECONDS);
    setStarted(false);
    setAnalysis(null);
    setShowSample(false);
    setSavedNotice(false);
  };

  const handleSubmit = async () => {
    if (!text.trim() || analysis) return;
    const result = analyzeWrittenResponse(text, prompt.targetWords);
    setAnalysis(result);
    const durationSeconds = Math.max(5, WRITING_SECONDS - secondsLeft);

    if (onCompleteEmbedded) {
      onCompleteEmbedded({
        detScore: result.detScore,
        accuracyPct: result.accuracyPct,
        durationSeconds,
        wordCount: result.wordCount,
        responseText: text.trim(),
      });
      return;
    }

    await onSaveSession({
      moduleType: 'write_photo',
      promptId: prompt.id,
      promptTitle: `Write Photo: ${prompt.title}`,
      detScore: result.detScore,
      accuracyPct: result.accuracyPct,
      durationSeconds,
      wordCount: result.wordCount,
      responseText: text.trim(),
      feedbackSummary: `Wrote ${result.wordCount} words across ${result.sentenceCount} sentences; ${result.academicWordsUsed.length} academic terms matched.`,
    });
    setSavedNotice(true);
  };

  return (
    <div className="space-y-5">
      {embeddedPromptIndex === undefined && (
        <div className="max-w-[960px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            {PHOTO_PROMPTS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPrompt(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  idx === promptIndex
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.title.split(' ').slice(0, 2).join(' ')}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">
            {prompt.settingLabel} · {prompt.level}
          </span>
        </div>
      )}

      <ExamFrame
        title="Write a description of the image below for 1 minute"
        secondsLeft={secondsLeft}
        totalSeconds={WRITING_SECONDS}
        metaLabel={`${liveWordCount} words`}
        footerLeft={
          analysis ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span
                className="font-semibold text-[#1466A6] tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Est. DET {analysis.detScore}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-700 tabular-nums">
                {analysis.wordCount} words · {analysis.sentenceCount} sentences
              </span>
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Saved
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs text-slate-500">
              Useful words: {prompt.targetWords.slice(0, 5).join(', ')}
            </span>
          )
        }
        footerRight={
          !analysis ? (
            <button
              type="button"
              disabled={liveWordCount < 5}
              onClick={handleSubmit}
              className="px-7 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] disabled:bg-slate-300 disabled:border-slate-400 disabled:cursor-not-allowed active:translate-y-[1px] active:border-b transition-all whitespace-nowrap cursor-pointer"
            >
              {onCompleteEmbedded ? 'Next' : 'Submit'}
            </button>
          ) : !onCompleteEmbedded ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSample((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {showSample ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
                {showSample ? 'Hide sample' : 'Sample answer'}
              </button>
              <button
                type="button"
                onClick={() => handleSelectPrompt((promptIndex + 1) % PHOTO_PROMPTS.length)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] transition-all whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Next photo
              </button>
            </div>
          ) : null
        }
      >
        {/* Classic DET side-by-side photo frame + spacious writing box */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          <div className="md:col-span-5 flex flex-col">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <SafeImage
                src={prompt.imageUrl}
                alt={prompt.imageAlt}
                fallbackTitle={prompt.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col">
            <label htmlFor="write-photo-area" className="sr-only">
              Write your response
            </label>
            <textarea
              id="write-photo-area"
              rows={7}
              value={text}
              disabled={Boolean(analysis)}
              maxLength={2800}
              onChange={(e) => {
                if (!started) setStarted(true);
                setText(e.target.value);
              }}
              placeholder="Your response..."
              className="w-full flex-1 min-h-[210px] px-5 py-4 text-base text-slate-900 leading-relaxed bg-white border-2 border-slate-200 rounded-xl focus:border-[#1466A6] focus:ring-0 disabled:bg-slate-50 resize-none"
            />
          </div>
        </div>

        {analysis && !onCompleteEmbedded && (
          <div className="mt-8 pt-6 border-t border-slate-200 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Strengths</h3>
                {analysis.strengths.length > 0 ? (
                  <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                    {analysis.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500 text-xs">Write a little more detail to unlock strengths.</p>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">How to score higher</h3>
                <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                  {analysis.improvements.map((imp) => (
                    <li key={imp}>{imp}</li>
                  ))}
                </ul>
              </div>
            </div>

            {showSample && (
              <div className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200">
                <p className="text-xs font-semibold text-[#1466A6] mb-1.5">
                  Reference Band 130+ response
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{prompt.sampleResponse}</p>
              </div>
            )}
          </div>
        )}
      </ExamFrame>
    </div>
  );
}
