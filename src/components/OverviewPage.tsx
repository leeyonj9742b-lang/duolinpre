import { ArrowRight } from 'lucide-react';
import { DET_SUBSCORES_INFO, HERO_IMAGE_URL } from '../data/detContent';
import { SafeImage } from './SafeImage';
import type { AppView, PracticeModuleType, UserProfile } from '../types';

interface OverviewPageProps {
  profile: UserProfile | null;
  onNavigate: (view: AppView) => void;
  onStartModule: (moduleType: PracticeModuleType) => void;
}

const MODULE_DIRECTORY: Array<{
  id: PracticeModuleType;
  index: string;
  title: string;
  meta: string;
  summary: string;
}> = [
  {
    id: 'read_select',
    index: '01',
    title: 'Read & Select',
    meta: 'Literacy · Comprehension · 90s sets',
    summary:
      'Separate authentic academic English words from convincing pseudo-words under timed exam conditions with immediate spelling notes.',
  },
  {
    id: 'fill_blanks',
    index: '02',
    title: 'Fill in the Blanks',
    meta: 'Literacy · Comprehension · 3 min passages',
    summary:
      'Complete missing word endings inside coherent C-test passages covering education, coastal transit, and traditional craft.',
  },
  {
    id: 'listen_type',
    index: '03',
    title: 'Listen & Type',
    meta: 'Comprehension · Conversation · 3 replays',
    summary:
      'Train auditory accuracy using spoken English playback at normal or slower speed, graded with a word-by-word diff.',
  },
  {
    id: 'write_photo',
    index: '04',
    title: 'Write About the Photo',
    meta: 'Literacy · Production · 60s timer',
    summary:
      'Describe documentary photographs with live feedback on length, sentence variety, connectors, and C1/C2 vocabulary.',
  },
  {
    id: 'speak_prompt',
    index: '05',
    title: 'Speaking Studio',
    meta: 'Conversation · Production · Mic recording',
    summary:
      'Record timed spoken responses with audio playback, live transcription where supported, pace (WPM), and filler-word checks.',
  },
];

export function OverviewPage({ profile, onNavigate, onStartModule }: OverviewPageProps) {
  const getSubscoreValue = (name: string): number | null => {
    if (!profile) return null;
    if (name === 'Literacy') return profile.estimatedLiteracy;
    if (name === 'Comprehension') return profile.estimatedComprehension;
    if (name === 'Conversation') return profile.estimatedConversation;
    if (name === 'Production') return profile.estimatedProduction;
    return null;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
      {/* Hero Split Section */}
      <section className="pt-10 pb-12 sm:pt-14 sm:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-wide text-[#1466A6] mb-4">
            Duolingo English Test Preparation · B1 to C2
          </p>
          <h1
            className="text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900 leading-[1.1] mb-5 max-w-xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Focused practice for every skill on the Duolingo English Test
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-lg">
            Strengthen academic vocabulary, sharpen spelling precision, and rehearse timed
            listening, writing, and speaking tasks modeled directly on the official exam format.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start practice session
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('vocabulary')}
              className="px-4 py-3 text-sm font-medium text-slate-700 hover:text-[#1466A6] transition-colors underline underline-offset-4 decoration-slate-300 hover:decoration-[#1466A6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Vocabulary Studio
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="w-full h-72 sm:h-96 lg:h-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <SafeImage
              src={HERO_IMAGE_URL}
              alt="Sunlit minimalist study desk with open notebook, fountain pen, eyeglasses, and ceramic mug beside a window."
              fallbackTitle="VerbaPrep Study Desk"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4-Column Subscore Strip */}
      <section className="py-8 border-y border-slate-200" aria-label="Test subscores">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {DET_SUBSCORES_INFO.map((item) => {
            const val = getSubscoreValue(item.name);
            return (
              <div key={item.name} className="flex flex-col">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <h2 className="text-base font-semibold text-slate-900">{item.name}</h2>
                  {val !== null ? (
                    <span
                      className="text-lg font-semibold text-[#1466A6] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {val}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">10–160</span>
                  )}
                </div>
                <p className="text-xs font-medium text-slate-500 mb-2">{item.skills}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Practice Directory */}
      <section className="py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2
              className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Interactive Practice Modules
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              Select an individual task to target a specific subscore, or launch the five-stage
              mock test to simulate a complete sitting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mock-test')}
            className="text-sm font-medium text-[#1466A6] hover:text-[#0F5287] underline underline-offset-4 decoration-[#1466A6]/40 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            Take mini mock test
          </button>
        </div>

        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {MODULE_DIRECTORY.map((mod) => (
            <div
              key={mod.id}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start md:items-center group"
            >
              <div className="md:col-span-4 flex items-baseline gap-4">
                <span
                  className="text-sm font-medium text-slate-400 tabular-nums shrink-0"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {mod.index}.
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 group-hover:text-[#1466A6] transition-colors">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{mod.meta}</p>
                </div>
              </div>

              <p className="md:col-span-6 text-sm text-slate-600 leading-relaxed">
                {mod.summary}
              </p>

              <div className="md:col-span-2 flex md:justify-end">
                <button
                  type="button"
                  onClick={() => onStartModule(mod.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-[#1466A6] hover:text-[#1466A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Calm Study Strategy Band */}
      <section className="pb-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2
              className="text-2xl font-semibold text-slate-900 tracking-tight mb-3"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              A realistic daily routine for steady score growth
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Choose a 2-week sprint, 1-month balanced schedule, 7-week skill builder, or 12-week
              foundation roadmap from zero to 160.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#1466A6] bg-[#EAF4FC] rounded-lg hover:bg-[#DCEDF9] transition-colors whitespace-nowrap cursor-pointer"
            >
              View study plans
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p
                className="text-xs font-medium text-[#1466A6] mb-1 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                01 · 5 min
              </p>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Word precision</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Complete one Read &amp; Select set and review five Vocabulary Studio flashcards with audio.
              </p>
            </div>
            <div>
              <p
                className="text-xs font-medium text-[#1466A6] mb-1 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                02 · 10 min
              </p>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Listening &amp; cloze</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Alternate one Fill in the Blanks passage with two Listen &amp; Type dictation sentences.
              </p>
            </div>
            <div>
              <p
                className="text-xs font-medium text-[#1466A6] mb-1 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                03 · 10 min
              </p>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Active output</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Draft a timed photo description and record one 60-second spoken answer, then check feedback.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
