import { useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { FillBlanksModule } from './modules/FillBlanksModule';
import { ListenTypeModule } from './modules/ListenTypeModule';
import { ReadSelectModule } from './modules/ReadSelectModule';
import { SpeakModule } from './modules/SpeakModule';
import { WritePhotoModule } from './modules/WritePhotoModule';
import type { SessionSubmitPayload } from '../types';

interface MockTestViewProps {
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
  onOpenProgress: () => void;
}

interface StageScore {
  label: string;
  detScore: number;
  accuracyPct: number;
  durationSeconds: number;
}

const STAGES = [
  'Read & Select',
  'Fill in the Blanks',
  'Listen & Type',
  'Write About the Photo',
  'Read Then Speak',
];

export function MockTestView({ onSaveSession, onOpenProgress }: MockTestViewProps) {
  const [stage, setStage] = useState<'intro' | 0 | 1 | 2 | 3 | 4 | 'report'>('intro');
  const [scores, setScores] = useState<StageScore[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);

  const finishStage = async (idx: number, score: StageScore) => {
    const nextScores = [...scores.filter((s) => s.label !== score.label), score];
    setScores(nextScores);

    if (idx < 4) {
      setStage((idx + 1) as 1 | 2 | 3 | 4);
      return;
    }

    const avgDet = Math.round(
      nextScores.reduce((acc, s) => acc + s.detScore, 0) / nextScores.length / 5
    ) * 5;
    const avgPct = Math.round(
      nextScores.reduce((acc, s) => acc + s.accuracyPct, 0) / nextScores.length
    );
    const totalDuration = nextScores.reduce((acc, s) => acc + s.durationSeconds, 0);

    await onSaveSession({
      moduleType: 'mock_test',
      promptId: 'mini_mock_v1',
      promptTitle: '5-Stage Mini Mock Test',
      detScore: Math.min(160, Math.max(10, avgDet)),
      accuracyPct: Math.min(100, Math.max(0, avgPct)),
      durationSeconds: Math.min(3600, Math.max(30, totalDuration)),
      wordCount: 5,
      responseText: nextScores.map((s) => `${s.label}: ${s.detScore}`).join(' | '),
      feedbackSummary: `Completed full 5-stage mock test with estimated overall score ${avgDet}.`,
    });
    setSavedNotice(true);
    setStage('report');
  };

  if (stage === 'intro') {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#1466A6] mb-2">
              Simulated Exam Sitting · Approximately 10 minutes
            </p>
            <h1
              className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight mb-3"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Five-Stage Mini Mock Test
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Move sequentially through one task from every core Duolingo English Test skill area
              and receive a combined readiness estimate across Literacy, Comprehension, Conversation,
              and Production.
            </p>
          </div>

          <ol className="divide-y divide-slate-100 border-y border-slate-200">
            {STAGES.map((label, idx) => (
              <li key={label} className="py-3.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-900">
                  <span
                    className="text-slate-400 mr-3 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    0{idx + 1}.
                  </span>
                  {label}
                </span>
                <span className="text-xs text-slate-500">Timed</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => {
              setScores([]);
              setSavedNotice(false);
              setStage(0);
            }}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
          >
            Begin mock test
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'report') {
    const overall =
      scores.length > 0
        ? Math.round(scores.reduce((acc, s) => acc + s.detScore, 0) / scores.length / 5) * 5
        : 10;
    const totalSec = scores.reduce((acc, s) => acc + s.durationSeconds, 0);

    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-[#1466A6] mb-1">Mini Mock Test Report</p>
              <h1
                className="text-3xl font-semibold text-slate-900 tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Estimated Overall Score
              </h1>
              <p className="text-sm text-slate-600 mt-1 tabular-nums">
                Completed 5 stages in {Math.max(1, Math.round(totalSec / 60))} min
              </p>
            </div>
            <p
              className="text-5xl font-semibold text-[#1466A6] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {overall}
            </p>
          </div>

          {savedNotice && (
            <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" aria-hidden="true" />
              Mock test report saved to your progress dashboard.
            </p>
          )}

          <div className="divide-y divide-slate-100">
            {scores.map((s) => (
              <div key={s.label} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{s.label}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {s.accuracyPct}% task accuracy · {s.durationSeconds}s
                  </p>
                </div>
                <span
                  className="text-lg font-semibold text-slate-900 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {s.detScore}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenProgress}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
            >
              View progress dashboard
            </button>
            <button
              type="button"
              onClick={() => setStage('intro')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Retake mock test
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-5 sm:px-6 py-8 space-y-5">
      {/* Stage progress indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold text-[#1466A6] tabular-nums">
            Question {stage + 1} of 5 · {STAGES[stage]}
          </span>
          <button
            type="button"
            onClick={() => setStage('intro')}
            className="text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Exit test
          </button>
        </div>
        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1466A6] transition-transform origin-left"
            style={{ transform: `scaleX(${(stage + 1) / 5})` }}
          />
        </div>
      </div>

      {stage === 0 && (
        <ReadSelectModule
          embeddedSetIndex={1}
          onSaveSession={onSaveSession}
          onCompleteEmbedded={(res) =>
            finishStage(0, { label: STAGES[0], ...res })
          }
        />
      )}
      {stage === 1 && (
        <FillBlanksModule
          embeddedPassageIndex={1}
          onSaveSession={onSaveSession}
          onCompleteEmbedded={(res) =>
            finishStage(1, { label: STAGES[1], ...res })
          }
        />
      )}
      {stage === 2 && (
        <ListenTypeModule
          embeddedIndex={3}
          onSaveSession={onSaveSession}
          onCompleteEmbedded={(res) =>
            finishStage(2, { label: STAGES[2], ...res })
          }
        />
      )}
      {stage === 3 && (
        <WritePhotoModule
          embeddedPromptIndex={2}
          onSaveSession={onSaveSession}
          onCompleteEmbedded={(res) =>
            finishStage(3, {
              label: STAGES[3],
              detScore: res.detScore,
              accuracyPct: res.accuracyPct,
              durationSeconds: res.durationSeconds,
            })
          }
        />
      )}
      {stage === 4 && (
        <SpeakModule
          embeddedMode="cue"
          onSaveSession={onSaveSession}
          onCompleteEmbedded={(res) =>
            finishStage(4, {
              label: STAGES[4],
              detScore: res.detScore,
              accuracyPct: res.accuracyPct,
              durationSeconds: res.durationSeconds,
            })
          }
        />
      )}
    </div>
  );
}
