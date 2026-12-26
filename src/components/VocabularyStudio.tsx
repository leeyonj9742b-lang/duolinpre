import { useMemo, useState } from 'react';
import { Bookmark, Check, RotateCcw, Search, Volume2, X } from 'lucide-react';
import { VOCAB_WORDS } from '../data/detContent';
import { accuracyToDetScore } from '../lib/scoring';
import { HowToImprovePanel } from './HowToImprovePanel';
import type {
  CefrLevel,
  SessionSubmitPayload,
  VocabProgressRecord,
  VocabWord,
} from '../types';

interface VocabularyStudioProps {
  progressMap: Record<string, VocabProgressRecord>;
  onToggleBookmark: (wordId: string, saved: boolean) => Promise<void>;
  onSaveNote: (wordId: string, note: string) => Promise<void>;
  onReviewWord: (wordId: string, rating: 'again' | 'good' | 'mastered') => Promise<void>;
  onSaveSession: (payload: SessionSubmitPayload) => Promise<void>;
}

const LEVELS: Array<CefrLevel | 'ALL'> = ['ALL', 'B2', 'C1', 'C2'];

export function VocabularyStudio({
  progressMap,
  onToggleBookmark,
  onSaveNote,
  onReviewWord,
  onSaveSession,
}: VocabularyStudioProps) {
  const [mode, setMode] = useState<'flashcards' | 'bank' | 'quiz'>('flashcards');
  const [levelFilter, setLevelFilter] = useState<CefrLevel | 'ALL'>('ALL');
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteSavedMsg, setNoteSavedMsg] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizStartedAt, setQuizStartedAt] = useState(() => Date.now());

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VOCAB_WORDS.filter((w) => {
      if (levelFilter !== 'ALL' && w.cefr !== levelFilter) return false;
      if (savedOnly && !progressMap[w.id]?.saved) return false;
      if (
        q &&
        !w.word.toLowerCase().includes(q) &&
        !w.definition.toLowerCase().includes(q) &&
        !w.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [levelFilter, savedOnly, searchQuery, progressMap]);

  const activeWord: VocabWord | undefined =
    filteredWords[cardIndex % Math.max(1, filteredWords.length)];

  const quizQuestions = useMemo(() => {
    const slice = VOCAB_WORDS.slice(0, 8);
    return slice.map((target, idx) => {
      const distractors = VOCAB_WORDS.filter((w) => w.id !== target.id)
        .filter((_, dIdx) => (dIdx + idx) % 6 === 0)
        .slice(0, 3);
      const options = [target, ...distractors].sort((a, b) => a.word.localeCompare(b.word));
      return { target, options };
    });
  }, []);

  const masteredCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'mastered').length,
    [progressMap]
  );

  const speakWord = (word: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const handleRate = async (rating: 'again' | 'good' | 'mastered') => {
    if (!activeWord) return;
    await onReviewWord(activeWord.id, rating);
    setFlipped(false);
    setEditingNoteId(null);
    setNoteSavedMsg(false);
    setCardIndex((i) => (i + 1) % Math.max(1, filteredWords.length));
  };

  const handleQuizAnswer = async (pickedId: string) => {
    if (quizChoice) return;
    const current = quizQuestions[quizIndex];
    setQuizChoice(pickedId);
    const isCorrect = pickedId === current.target.id;
    const nextCorrect = quizCorrect + (isCorrect ? 1 : 0);
    setQuizCorrect(nextCorrect);

    if (quizIndex === quizQuestions.length - 1) {
      const accuracyPct = Math.round((nextCorrect / quizQuestions.length) * 100);
      const detScore = accuracyToDetScore(accuracyPct);
      const durationSeconds = Math.max(10, Math.round((Date.now() - quizStartedAt) / 1000));
      setTimeout(() => {
        setQuizFinished(true);
      }, 650);
      await onSaveSession({
        moduleType: 'vocab_quiz',
        promptId: 'vocab_quiz_core',
        promptTitle: 'Academic Vocabulary Quiz (8 words)',
        detScore,
        accuracyPct,
        durationSeconds,
        wordCount: quizQuestions.length,
        responseText: `${nextCorrect}/${quizQuestions.length} definitions matched.`,
        feedbackSummary: `Scored ${accuracyPct}% on high-frequency DET vocabulary recall.`,
      });
    }
  };

  const restartQuiz = () => {
    setQuizIndex(0);
    setQuizChoice(null);
    setQuizCorrect(0);
    setQuizFinished(false);
    setQuizStartedAt(Date.now());
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-[#1466A6] mb-1.5">
            Academic Lexicon · {masteredCount} of {VOCAB_WORDS.length} mastered
          </p>
          <h1
            className="text-3xl font-semibold tracking-tight text-slate-900"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Vocabulary Studio
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {[
            { id: 'flashcards', label: 'Flashcards' },
            { id: 'bank', label: 'Word Bank' },
            { id: 'quiz', label: 'Quick Quiz' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id as 'flashcards' | 'bank' | 'quiz')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters for Flashcards & Word Bank */}
      {mode !== 'quiz' && (
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setLevelFilter(lvl);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    levelFilter === lvl
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'ALL' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSavedOnly((v) => !v);
                setCardIndex(0);
                setFlipped(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                savedOnly
                  ? 'bg-[#EAF4FC] border-[#1466A6] text-[#1466A6]'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              Saved only
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCardIndex(0);
              }}
              placeholder="Search words or topics..."
              aria-label="Search vocabulary words"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:border-[#1466A6] focus:ring-0"
            />
          </div>
        </div>
      )}

      {/* Mode 1: Spaced Repetition Flashcards */}
      {mode === 'flashcards' && (
        <div className="max-w-2xl mx-auto">
          {!activeWord ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm text-slate-600 mb-3">
                No vocabulary cards match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLevelFilter('ALL');
                  setSavedOnly(false);
                  setSearchQuery('');
                }}
                className="text-sm font-medium text-[#1466A6] underline underline-offset-4 cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  Card {(cardIndex % filteredWords.length) + 1} of {filteredWords.length}
                </span>
                <span>
                  {progressMap[activeWord.id]?.status
                    ? `Status: ${progressMap[activeWord.id].status}`
                    : 'Status: new'}
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 min-h-[340px] flex flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs font-medium text-slate-500">
                    {activeWord.cefr} · {activeWord.partOfSpeech} · {activeWord.category}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakWord(activeWord.word)}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#1466A6] transition-colors cursor-pointer"
                      aria-label={`Pronounce ${activeWord.word}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark(activeWord.id, !progressMap[activeWord.id]?.saved)
                      }
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        progressMap[activeWord.id]?.saved
                          ? 'text-[#1466A6] bg-[#EAF4FC]'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                      aria-label={
                        progressMap[activeWord.id]?.saved
                          ? `Remove ${activeWord.word} from saved words`
                          : `Save ${activeWord.word}`
                      }
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={progressMap[activeWord.id]?.saved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>

                {!flipped ? (
                  <div className="py-10 text-center">
                    <h2
                      className="text-4xl sm:text-5xl font-semibold text-slate-900 tracking-tight mb-3"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {activeWord.word}
                    </h2>
                    <p
                      className="text-sm text-slate-500"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {activeWord.phonetic}
                    </p>
                  </div>
                ) : (
                  <div className="py-4 space-y-4">
                    <div>
                      <h2
                        className="text-2xl font-semibold text-slate-900 mb-1"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {activeWord.word}
                      </h2>
                      <p className="text-base text-slate-800 leading-relaxed">
                        {activeWord.definition}
                      </p>
                    </div>
                    <p className="text-sm text-slate-600 italic leading-relaxed">
                      “{activeWord.example}”
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 pt-3 border-t border-slate-100">
                      <div>
                        <span className="font-semibold text-slate-800">Collocations: </span>
                        {activeWord.collocations.join(', ')}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">Synonyms: </span>
                        {activeWord.synonyms.join(', ')}
                      </div>
                    </div>
                    <p className="text-xs text-[#1466A6] bg-[#EAF4FC]/70 p-3 rounded-lg">
                      <strong>DET tip:</strong> {activeWord.detTip}
                    </p>

                    {/* Personal Note */}
                    <div className="pt-2">
                      {editingNoteId === activeWord.id ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            maxLength={400}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Write your own example sentence..."
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#1466A6] focus:ring-0"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await onSaveNote(activeWord.id, noteDraft);
                                setEditingNoteId(null);
                                setNoteSavedMsg(true);
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-[#1466A6] rounded-md cursor-pointer"
                            >
                              Save note
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-500 truncate">
                            {progressMap[activeWord.id]?.personalNote
                              ? `Note: ${progressMap[activeWord.id].personalNote}`
                              : noteSavedMsg
                                ? 'Note saved.'
                                : 'No personal sentence saved yet.'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(activeWord.id);
                              setNoteDraft(progressMap[activeWord.id]?.personalNote || '');
                              setNoteSavedMsg(false);
                            }}
                            className="font-medium text-[#1466A6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {progressMap[activeWord.id]?.personalNote ? 'Edit note' : 'Add note'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100">
                  {!flipped ? (
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="w-full py-3 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
                    >
                      Reveal definition &amp; usage
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleRate('again')}
                        className="py-2.5 px-3 text-xs sm:text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                      >
                        Review again
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('good')}
                        className="py-2.5 px-3 text-xs sm:text-sm font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors cursor-pointer"
                      >
                        Getting it
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('mastered')}
                        className="py-2.5 px-3 text-xs sm:text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                      >
                        Mastered
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Searchable Word Bank Table */}
      {mode === 'bank' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="divide-y divide-slate-200">
            {filteredWords.map((w) => {
              const prog = progressMap[w.id];
              return (
                <div
                  key={w.id}
                  className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                >
                  <div className="md:col-span-3">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-slate-900">{w.word}</span>
                      <button
                        type="button"
                        onClick={() => speakWord(w.word)}
                        className="text-slate-400 hover:text-[#1466A6] cursor-pointer"
                        aria-label={`Pronounce ${w.word}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {w.cefr} · {w.partOfSpeech} · {w.phonetic}
                    </p>
                  </div>

                  <div className="md:col-span-7 space-y-1">
                    <p className="text-sm text-slate-800">{w.definition}</p>
                    <p className="text-xs text-slate-500 italic">“{w.example}”</p>
                  </div>

                  <div className="md:col-span-2 flex md:justify-end items-center gap-3">
                    <span className="text-xs font-medium text-slate-500 capitalize">
                      {prog?.status || 'new'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(w.id, !prog?.saved)}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        prog?.saved
                          ? 'text-[#1466A6] bg-[#EAF4FC]'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                      aria-label={prog?.saved ? `Unsave ${w.word}` : `Save ${w.word}`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={prog?.saved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredWords.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                No matching vocabulary entries found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: Vocabulary Recall Quiz */}
      {mode === 'quiz' && (
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {quizFinished ? (
            <div className="text-center py-6 space-y-4">
              <p className="text-xs font-medium text-[#1466A6]">Quiz complete</p>
              <h2
                className="text-3xl font-semibold text-slate-900 tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {quizCorrect} of {quizQuestions.length} correct
              </h2>
              <p className="text-sm text-slate-600">
                Estimated DET vocabulary score:{' '}
                <strong
                  className="text-[#1466A6] tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {accuracyToDetScore(Math.round((quizCorrect / quizQuestions.length) * 100))}
                </strong>
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={restartQuiz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Retake quiz
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const current = quizQuestions[quizIndex];
              return (
                <div className="space-y-6">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="tabular-nums">
                      Question {quizIndex + 1} of {quizQuestions.length}
                    </span>
                    <span className="tabular-nums">Score: {quizCorrect}</span>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 mb-2">
                      Choose the academic word that matches this definition:
                    </p>
                    <h2 className="text-xl font-semibold text-slate-900 leading-snug">
                      “{current.target.definition}”
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {current.options.map((opt) => {
                      const isPicked = quizChoice === opt.id;
                      const isRight = opt.id === current.target.id;

                      let cls =
                        'border-slate-200 bg-[#F7F9FB] text-slate-900 hover:border-[#1466A6] hover:bg-white';
                      if (quizChoice) {
                        if (isRight) cls = 'border-emerald-300 bg-emerald-50 text-emerald-900';
                        else if (isPicked) cls = 'border-red-300 bg-red-50 text-red-900';
                        else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(quizChoice)}
                          onClick={() => handleQuizAnswer(opt.id)}
                          className={`min-h-[52px] px-4 py-3 rounded-lg border text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                        >
                          <span>{opt.word}</span>
                          {quizChoice && isRight && (
                            <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                          )}
                          {quizChoice && isPicked && !isRight && (
                            <X className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {quizChoice && quizIndex < quizQuestions.length - 1 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setQuizIndex((i) => i + 1);
                          setQuizChoice(null);
                        }}
                        className="px-5 py-2.5 text-sm font-medium text-white bg-[#1466A6] rounded-lg hover:bg-[#0F5287] transition-colors cursor-pointer"
                      >
                        Next question
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      <HowToImprovePanel skillId="vocabulary" maxWidthClass="max-w-full" />
    </div>
  );
}
