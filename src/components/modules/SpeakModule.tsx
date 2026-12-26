import { useEffect, useRef, useState } from 'react';
import { Check, Mic, RotateCcw, Square } from 'lucide-react';
import { PHOTO_PROMPTS, SPEAKING_CUE_CARDS } from '../../data/detContent';
import { analyzeSpokenResponse, formatDuration } from '../../lib/scoring';
import { ExamFrame } from '../ExamFrame';
import { SafeImage } from '../SafeImage';
import type { SessionSubmitPayload, SpeakingAnalysis } from '../../types';

interface SpeakModuleProps {
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  embeddedMode?: 'cue';
  onCompleteEmbedded?: (result: {
    detScore: number;
    accuracyPct: number;
    durationSeconds: number;
    wordCount: number;
    responseText: string;
  }) => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

const TARGET_SPEAK_SECONDS = 90;

export function SpeakModule({
  onSaveSession,
  embeddedMode,
  onCompleteEmbedded,
}: SpeakModuleProps) {
  const [mode, setMode] = useState<'cue' | 'photo'>(embeddedMode ?? 'cue');
  const [index, setIndex] = useState(0);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SpeakingAnalysis | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timerRef = useRef<number | null>(null);

  const currentCue = SPEAKING_CUE_CARDS[index % SPEAKING_CUE_CARDS.length];
  const currentPhoto = PHOTO_PROMPTS[index % PHOTO_PROMPTS.length];

  const stopResources = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop race
      }
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopResources();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const resetAttempt = (nextMode = mode, nextIdx = index) => {
    stopResources();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setMode(nextMode);
    setIndex(nextIdx);
    setIsRecording(false);
    setElapsedSeconds(0);
    setAudioUrl(null);
    setTranscript('');
    setMicError(null);
    setAnalysis(null);
    setSavedNotice(false);
  };

  const startRecording = async () => {
    setMicError(null);
    setAnalysis(null);
    setTranscript('');
    setElapsedSeconds(0);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);

      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (RecognitionCtor) {
        const rec = new RecognitionCtor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.onresult = (event) => {
          let combined = '';
          for (let i = 0; i < event.results.length; i += 1) {
            combined += `${event.results[i][0].transcript} `;
          }
          setTranscript(combined.trim());
        };
        rec.onerror = () => {
          // Graceful fallback
        };
        try {
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // Ignore unsupported browser state
        }
      }
    } catch {
      setMicError(
        'Microphone access is unavailable. You can type your spoken answer below to check pacing and vocabulary.'
      );
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    stopResources();
  };

  const handleEvaluate = async () => {
    if (isRecording) stopRecording();
    const effectiveDuration = Math.max(
      elapsedSeconds,
      transcript.trim() ? Math.round(transcript.trim().split(/\s+/).length / 2.1) : 10
    );
    const result = analyzeSpokenResponse(transcript, effectiveDuration);
    setAnalysis(result);

    const promptId = mode === 'cue' ? currentCue.id : currentPhoto.id;
    const promptTitle =
      mode === 'cue' ? `Speak Cue: ${currentCue.title}` : `Speak Photo: ${currentPhoto.title}`;

    if (onCompleteEmbedded) {
      onCompleteEmbedded({
        detScore: result.detScore,
        accuracyPct: result.accuracyPct,
        durationSeconds: effectiveDuration,
        wordCount: result.wordCount,
        responseText: transcript.trim(),
      });
      return;
    }

    await onSaveSession({
      moduleType: 'speak_prompt',
      promptId,
      promptTitle,
      detScore: result.detScore,
      accuracyPct: result.accuracyPct,
      durationSeconds: Math.min(3600, effectiveDuration),
      wordCount: result.wordCount,
      responseText: transcript.trim(),
      feedbackSummary: `Spoke for ${effectiveDuration}s (${result.wordCount} transcribed words, ${result.wordsPerMinute} WPM).`,
    });
    setSavedNotice(true);
  };

  const secondsLeft = Math.max(0, TARGET_SPEAK_SECONDS - elapsedSeconds);

  return (
    <div className="space-y-5">
      {!embeddedMode && (
        <div className="max-w-[960px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => resetAttempt('cue', 0)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'cue'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Read Then Speak
            </button>
            <button
              type="button"
              onClick={() => resetAttempt('photo', 0)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'photo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Speak About the Photo
            </button>
          </div>

          <button
            type="button"
            onClick={() => resetAttempt(mode, (index + 1) % 4)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1466A6] hover:text-[#0F5287] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Next prompt
          </button>
        </div>
      )}

      <ExamFrame
        title={
          mode === 'cue'
            ? 'Speak about the topic below for 90 seconds'
            : 'Speak about the image below for 90 seconds'
        }
        secondsLeft={secondsLeft}
        totalSeconds={TARGET_SPEAK_SECONDS}
        metaLabel={
          isRecording
            ? `Recording · ${formatDuration(elapsedSeconds)}`
            : mode === 'cue'
              ? currentCue.level
              : currentPhoto.level
        }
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
                {analysis.wordsPerMinute} WPM · {analysis.fillerCount} fillers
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
              {isRecording
                ? 'Speak clearly at a steady pace — click Stop when finished.'
                : 'Aim for at least 45–60 seconds of continuous speaking.'}
            </span>
          )
        }
        footerRight={
          !analysis ? (
            <button
              type="button"
              disabled={isRecording || (!audioUrl && !transcript.trim())}
              onClick={handleEvaluate}
              className="px-7 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] disabled:bg-slate-300 disabled:border-slate-400 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
            >
              {onCompleteEmbedded ? 'Finish test' : 'Submit'}
            </button>
          ) : !onCompleteEmbedded ? (
            <button
              type="button"
              onClick={() => resetAttempt(mode, (index + 1) % 4)}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1466A6] border-b-[3px] border-[#0D4675] rounded-xl hover:bg-[#0F5287] transition-all whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Next prompt
            </button>
          ) : null
        }
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Prompt Card */}
          <div
            className={`p-6 rounded-xl bg-[#FAFBFD] border border-slate-200 ${
              mode === 'photo' ? 'grid grid-cols-1 md:grid-cols-12 gap-6 items-center' : ''
            }`}
          >
            {mode === 'photo' && (
              <div className="md:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={currentPhoto.imageUrl}
                  alt={currentPhoto.imageAlt}
                  fallbackTitle={currentPhoto.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className={mode === 'photo' ? 'md:col-span-7 space-y-3' : 'space-y-3'}>
              <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                {mode === 'cue' ? currentCue.prompt : currentPhoto.speakingPrompt}
              </p>
              <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                {(mode === 'cue'
                  ? currentCue.bulletPoints
                  : currentPhoto.speakingSamplePoints
                ).map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Centered DET-style Recording Control Stage */}
          <div className="flex flex-col items-center gap-4 py-2">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#1466A6] border-b-[4px] border-[#0D4675] rounded-full hover:bg-[#0F5287] active:translate-y-[1px] transition-all cursor-pointer"
              >
                <Mic className="w-5 h-5" aria-hidden="true" />
                {audioUrl ? 'Record again' : 'Start speaking'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-red-600 border-b-[4px] border-red-800 rounded-full hover:bg-red-700 active:translate-y-[1px] transition-all cursor-pointer ring-8 ring-red-600/15"
              >
                <Square className="w-4 h-4" aria-hidden="true" />
                Stop · {formatDuration(elapsedSeconds)}
              </button>
            )}

            {micError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-center max-w-lg">
                {micError}
              </p>
            )}

            {audioUrl && (
              <div className="w-full max-w-md pt-1">
                <audio controls src={audioUrl} className="w-full h-10" />
              </div>
            )}
          </div>

          {/* Clean optional transcript editor */}
          <div>
            <label
              htmlFor="speaking-transcript"
              className="block text-xs font-medium text-slate-500 mb-1.5"
            >
              Transcript (auto-captured in supported browsers, editable)
            </label>
            <textarea
              id="speaking-transcript"
              rows={3}
              value={transcript}
              maxLength={2800}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your spoken words appear here..."
              className="w-full px-4 py-3 text-sm text-slate-900 leading-relaxed bg-white border border-slate-200 rounded-xl focus:border-[#1466A6] focus:ring-0 resize-none"
            />
          </div>

          {analysis && !onCompleteEmbedded && (
            <div className="pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              {analysis.strengths.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1.5">Strengths</h4>
                  <ul className="space-y-1 text-slate-600 list-disc pl-4">
                    {analysis.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <h4 className="font-semibold text-slate-900 mb-1.5">Next steps</h4>
                <ul className="space-y-1 text-slate-600 list-disc pl-4">
                  {analysis.improvements.map((imp) => (
                    <li key={imp}>{imp}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </ExamFrame>
    </div>
  );
}
