export type AppView = 'overview' | 'practice' | 'vocabulary' | 'plans' | 'mock-test' | 'progress';

export type PracticeModuleType =
  | 'read_select'
  | 'fill_blanks'
  | 'listen_type'
  | 'write_photo'
  | 'speak_prompt';

export type SessionModuleType = PracticeModuleType | 'vocab_quiz' | 'mock_test';

export type VocabStatus = 'learning' | 'reviewing' | 'mastered';

export type CefrLevel = 'B1' | 'B2' | 'C1' | 'C2';

export interface UserProfile {
  userId: string;
  displayName: string;
  targetScore: number;
  dailyGoalMinutes: number;
  estimatedOverall: number;
  estimatedLiteracy: number;
  estimatedComprehension: number;
  estimatedConversation: number;
  estimatedProduction: number;
  streakDays: number;
  lastPracticeDate: string;
  totalSessions: number;
  totalWordsMastered: number;
  totalMinutesPracticed: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VocabProgressRecord {
  userId: string;
  wordId: string;
  status: VocabStatus;
  saved: boolean;
  attempts: number;
  correctCount: number;
  intervalDays: number;
  nextReviewDate: string;
  personalNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PracticeSessionRecord {
  userId: string;
  sessionId: string;
  moduleType: SessionModuleType;
  promptId: string;
  promptTitle: string;
  detScore: number;
  accuracyPct: number;
  durationSeconds: number;
  wordCount: number;
  responseText: string;
  feedbackSummary: string;
  createdAt?: unknown;
  createdAtIso?: string;
}

export interface VocabWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb';
  cefr: CefrLevel;
  category: string;
  definition: string;
  example: string;
  collocations: string[];
  synonyms: string[];
  detTip: string;
}

export interface ReadSelectWord {
  text: string;
  isReal: boolean;
  note: string;
}

export interface ReadSelectSet {
  id: string;
  title: string;
  level: CefrLevel;
  timeLimitSeconds: number;
  words: ReadSelectWord[];
}

export interface FillBlankPassage {
  id: string;
  title: string;
  topic: string;
  level: CefrLevel;
  timeLimitSeconds: number;
  /** Segments separated by blanks: plain text alternating with blank word specs */
  segments: Array<
    | { kind: 'text'; value: string }
    | { kind: 'blank'; prefix: string; answerSuffix: string; fullWord: string; hint: string }
  >;
}

export interface ListenTypeItem {
  id: string;
  title: string;
  level: CefrLevel;
  sentence: string;
  focusNote: string;
}

export interface PhotoPrompt {
  id: string;
  title: string;
  imageUrl: string;
  imageAlt: string;
  level: CefrLevel;
  settingLabel: string;
  targetWords: string[];
  guidingQuestions: string[];
  sampleResponse: string;
  speakingPrompt: string;
  speakingSamplePoints: string[];
}

export interface SpeakingCueCard {
  id: string;
  title: string;
  level: CefrLevel;
  category: string;
  prompt: string;
  bulletPoints: string[];
  usefulPhrases: string[];
  modelOpening: string;
}

export interface SessionSubmitPayload {
  moduleType: SessionModuleType;
  promptId: string;
  promptTitle: string;
  detScore: number;
  accuracyPct: number;
  durationSeconds: number;
  wordCount: number;
  responseText: string;
  feedbackSummary: string;
}

export interface WritingAnalysis {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  uniqueWordRatio: number;
  matchedTargetWords: string[];
  academicWordsUsed: string[];
  connectorsUsed: string[];
  hasCapitalStart: boolean;
  hasEndPunctuation: boolean;
  detScore: number;
  accuracyPct: number;
  strengths: string[];
  improvements: string[];
}

export interface SpeakingAnalysis {
  wordCount: number;
  wordsPerMinute: number;
  fillerCount: number;
  fillersFound: string[];
  academicWordsUsed: string[];
  detScore: number;
  accuracyPct: number;
  strengths: string[];
  improvements: string[];
}

export interface DictationDiffToken {
  word: string;
  status: 'correct' | 'missing' | 'extra' | 'wrong';
  expected?: string;
}

export interface DictationResult {
  accuracyPct: number;
  detScore: number;
  tokens: DictationDiffToken[];
  expectedCount: number;
  correctCount: number;
}
