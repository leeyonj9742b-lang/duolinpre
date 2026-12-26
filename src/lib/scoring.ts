import type {
  DictationDiffToken,
  DictationResult,
  SpeakingAnalysis,
  WritingAnalysis,
} from '../types';

const ACADEMIC_LEXICON = new Set([
  'abundant', 'accessible', 'accommodate', 'accomplish', 'accumulate', 'accurate',
  'adjacent', 'advocate', 'aesthetic', 'allocate', 'ambiguous', 'anticipate',
  'apparent', 'appreciate', 'appropriate', 'artisan', 'atmosphere', 'authentic',
  'beneficial', 'bustling', 'canvas', 'collaborate', 'commuter', 'comprehensive',
  'concentrate', 'consequently', 'considerable', 'consistent', 'contemporary',
  'contribute', 'convene', 'converse', 'craftsmanship', 'crucial', 'cultivate',
  'demonstrate', 'depict', 'destination', 'deteriorate', 'diverse', 'domestic',
  'elaborate', 'emphasize', 'encounter', 'engaging', 'enhance', 'enthusiastic',
  'environment', 'essential', 'evaluate', 'evident', 'expand', 'explicit',
  'facilitate', 'flexible', 'flourish', 'focused', 'foreground', 'foster',
  'fundamental', 'generate', 'genuine', 'gradually', 'harmonious', 'heritage',
  'highlight', 'horizon', 'illustrate', 'implement', 'implication', 'incentive',
  'inevitable', 'infrastructure', 'innovative', 'insight', 'integrate', 'interact',
  'leisure', 'livelihood', 'maintain', 'meaningful', 'meticulous', 'moderate',
  'navigate', 'neighborhood', 'notable', 'numerous', 'nurture', 'objective',
  'observe', 'occasion', 'optimize', 'organic', 'outcome', 'overlooking',
  'participate', 'particular', 'passive', 'patience', 'pedestrian', 'perspective',
  'phenomenon', 'picturesque', 'potential', 'pragmatic', 'precision', 'predominant',
  'preserve', 'primary', 'prioritize', 'procedure', 'productive', 'prominent',
  'prosperous', 'provide', 'purchase', 'purposeful', 'reflect', 'refreshing',
  'regional', 'reinforce', 'relevant', 'remarkable', 'resilient', 'resource',
  'restore', 'routine', 'scattered', 'serene', 'significant', 'simultaneously',
  'sophisticated', 'spacious', 'strategic', 'substantial', 'sufficient', 'sunlit',
  'sustainable', 'tangible', 'technique', 'texture', 'thrive', 'traditional',
  'tranquil', 'transition', 'transparent', 'transport', 'undergo', 'underlying',
  'unique', 'urban', 'utilize', 'variety', 'vibrant', 'vicinity', 'volunteer',
  'whereas', 'wholesome', 'workshop',
]);

const CONNECTORS = [
  'however', 'moreover', 'furthermore', 'therefore', 'meanwhile', 'consequently',
  'although', 'whereas', 'nevertheless', 'in addition', 'for example', 'for instance',
  'as a result', 'on the other hand', 'in contrast', 'overall', 'finally', 'because',
  'while', 'since', 'specifically', 'additionally',
];

const FILLER_PATTERNS = ['um', 'uh', 'er', 'ah', 'basically', 'literally', 'actually'];

function roundDet(raw: number): number {
  const clamped = Math.min(160, Math.max(10, raw));
  return Math.round(clamped / 5) * 5;
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ''))
    .filter(Boolean);
}

export function analyzeWrittenResponse(
  text: string,
  targetWords: string[] = []
): WritingAnalysis {
  const trimmed = text.trim();
  const words = tokenizeWords(trimmed);
  const wordCount = words.length;

  const sentenceParts = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  const sentenceCount = Math.max(trimmed.length > 0 ? 1 : 0, sentenceParts.length);
  const avgWordsPerSentence = sentenceCount > 0 ? Math.round((wordCount / sentenceCount) * 10) / 10 : 0;

  const uniqueSet = new Set(words);
  const uniqueWordRatio = wordCount > 0 ? Math.round((uniqueSet.size / wordCount) * 100) : 0;

  const lowerText = trimmed.toLowerCase();
  const matchedTargetWords = targetWords.filter((tw) => {
    const base = tw.toLowerCase().slice(0, Math.max(4, tw.length - 2));
    return lowerText.includes(base);
  });

  const academicWordsUsed = Array.from(uniqueSet).filter((w) => ACADEMIC_LEXICON.has(w));
  const connectorsUsed = CONNECTORS.filter((c) => lowerText.includes(c));

  const hasCapitalStart = trimmed.length > 0 && /^[A-Z]/.test(trimmed);
  const hasEndPunctuation = trimmed.length > 0 && /[.!?]["']?$/.test(trimmed);

  // Compute realistic DET score heuristic based on length, complexity, vocabulary, mechanics
  let score = 45;
  if (wordCount >= 15) score += 15;
  if (wordCount >= 30) score += 15;
  if (wordCount >= 50) score += 15;
  if (wordCount >= 70) score += 10;
  if (sentenceCount >= 2) score += 8;
  if (sentenceCount >= 3) score += 7;
  if (avgWordsPerSentence >= 11 && avgWordsPerSentence <= 26) score += 8;
  if (uniqueWordRatio >= 65 && wordCount >= 20) score += 8;
  score += Math.min(18, academicWordsUsed.length * 4);
  score += Math.min(10, connectorsUsed.length * 4);
  score += Math.min(8, matchedTargetWords.length * 2);
  if (hasCapitalStart) score += 3;
  if (hasEndPunctuation) score += 3;
  if (wordCount < 10) score = Math.min(score, 55);

  const detScore = wordCount === 0 ? 10 : roundDet(score);
  const accuracyPct = Math.min(100, Math.round((detScore / 150) * 100));

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (wordCount >= 45) {
    strengths.push(`Strong length (${wordCount} words), well above the minimum DET expectation.`);
  } else {
    improvements.push(`Aim for 50–80 words to fully develop details about people, setting, and mood (currently ${wordCount}).`);
  }

  if (sentenceCount >= 3) {
    strengths.push(`Good sentence progression across ${sentenceCount} complete sentences.`);
  } else {
    improvements.push('Write 3 to 4 distinct sentences covering foreground action, background setting, and overall impression.');
  }

  if (academicWordsUsed.length >= 2) {
    strengths.push(`Precise descriptive vocabulary detected (${academicWordsUsed.slice(0, 4).join(', ')}).`);
  } else {
    improvements.push('Replace general words like "nice", "good", or "many" with specific adjectives or verbs from the prompt cues.');
  }

  if (connectorsUsed.length >= 1) {
    strengths.push(`Effective linking words (${connectorsUsed.slice(0, 3).join(', ')}) improve flow.`);
  } else {
    improvements.push('Add transition words such as "meanwhile", "while", "furthermore", or "in addition" to connect clauses.');
  }

  if (!hasCapitalStart || !hasEndPunctuation) {
    improvements.push('Check capitalization at the start of sentences and end with final punctuation.');
  }

  return {
    wordCount,
    sentenceCount,
    avgWordsPerSentence,
    uniqueWordRatio,
    matchedTargetWords,
    academicWordsUsed,
    connectorsUsed,
    hasCapitalStart,
    hasEndPunctuation,
    detScore,
    accuracyPct,
    strengths,
    improvements,
  };
}

export function analyzeSpokenResponse(
  transcript: string,
  durationSeconds: number
): SpeakingAnalysis {
  const words = tokenizeWords(transcript);
  const wordCount = words.length;
  const safeSeconds = Math.max(5, durationSeconds);
  const wordsPerMinute = Math.round((wordCount / safeSeconds) * 60);

  const fillersFound: string[] = [];
  let fillerCount = 0;
  for (const w of words) {
    if (FILLER_PATTERNS.includes(w)) {
      fillerCount += 1;
      if (!fillersFound.includes(w)) fillersFound.push(w);
    }
  }

  const uniqueSet = new Set(words);
  const academicWordsUsed = Array.from(uniqueSet).filter((w) => ACADEMIC_LEXICON.has(w));

  let score = 50;
  if (durationSeconds >= 25) score += 15;
  if (durationSeconds >= 45) score += 15;
  if (durationSeconds >= 60) score += 10;

  if (wordCount > 0) {
    if (wordsPerMinute >= 105 && wordsPerMinute <= 165) score += 18;
    else if (wordsPerMinute >= 80 && wordsPerMinute <= 185) score += 10;
    else score += 4;

    score += Math.min(20, academicWordsUsed.length * 5);
    score -= Math.min(16, fillerCount * 3);
  } else {
    // If browser didn't produce a transcript, estimate conservatively from speaking duration
    score = durationSeconds >= 45 ? 100 : durationSeconds >= 25 ? 85 : 65;
  }

  const detScore = durationSeconds < 5 ? 10 : roundDet(score);
  const accuracyPct = Math.min(100, Math.round((detScore / 150) * 100));

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (durationSeconds >= 45) {
    strengths.push(`Sustained speaking for ${durationSeconds}s, meeting DET fluency stamina.`);
  } else {
    improvements.push(`Try to speak for at least 45–60 seconds so you can cover every bullet point thoroughly (recorded ${durationSeconds}s).`);
  }

  if (wordCount > 0) {
    if (wordsPerMinute >= 105 && wordsPerMinute <= 165) {
      strengths.push(`Natural pacing at ${wordsPerMinute} words per minute.`);
    } else if (wordsPerMinute < 105) {
      improvements.push(`Pace was slightly slow (${wordsPerMinute} WPM). Aim for 115–150 WPM using natural phrases.`);
    } else {
      improvements.push(`Pace was brisk (${wordsPerMinute} WPM). Slow down slightly for clearer pronunciation.`);
    }

    if (fillerCount <= 1) {
      strengths.push('Minimal filler words — delivery stayed focused and direct.');
    } else {
      improvements.push(`Detected ${fillerCount} filler words (${fillersFound.join(', ')}). Replace pauses with short breaths or structured linkers.`);
    }
  } else {
    improvements.push('No live transcript was captured by this browser. Replay your audio and verify clear pronunciation, natural pace, and complete answers.');
  }

  return {
    wordCount,
    wordsPerMinute,
    fillerCount,
    fillersFound,
    academicWordsUsed,
    detScore,
    accuracyPct,
    strengths,
    improvements,
  };
}

export function gradeDictation(expectedSentence: string, userInput: string): DictationResult {
  const expected = expectedSentence
    .replace(/[.,!?;:"()]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const actual = userInput
    .replace(/[.,!?;:"()]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const tokens: DictationDiffToken[] = [];
  let i = 0;
  let j = 0;
  let correctCount = 0;

  while (i < expected.length || j < actual.length) {
    const exp = expected[i];
    const act = actual[j];

    if (exp && act && exp.toLowerCase() === act.toLowerCase()) {
      tokens.push({ word: exp, status: 'correct' });
      correctCount += 1;
      i += 1;
      j += 1;
    } else if (exp && actual[j + 1] && exp.toLowerCase() === actual[j + 1].toLowerCase()) {
      tokens.push({ word: act, status: 'extra' });
      j += 1;
    } else if (actual[j] && expected[i + 1] && expected[i + 1].toLowerCase() === act.toLowerCase()) {
      tokens.push({ word: exp, status: 'missing' });
      i += 1;
    } else if (exp && act) {
      tokens.push({ word: act, status: 'wrong', expected: exp });
      i += 1;
      j += 1;
    } else if (exp) {
      tokens.push({ word: exp, status: 'missing' });
      i += 1;
    } else if (act) {
      tokens.push({ word: act, status: 'extra' });
      j += 1;
    }
  }

  const expectedCount = expected.length || 1;
  const accuracyPct = Math.round((correctCount / expectedCount) * 100);
  const detScore = roundDet(45 + accuracyPct * 1.1);

  return {
    accuracyPct,
    detScore,
    tokens,
    expectedCount: expected.length,
    correctCount,
  };
}

export function accuracyToDetScore(accuracyPct: number): number {
  return roundDet(40 + Math.min(100, Math.max(0, accuracyPct)) * 1.15);
}

export function formatModuleLabel(moduleType: string): string {
  switch (moduleType) {
    case 'read_select':
      return 'Read & Select';
    case 'fill_blanks':
      return 'Fill in the Blanks';
    case 'listen_type':
      return 'Listen & Type';
    case 'write_photo':
      return 'Write About the Photo';
    case 'speak_prompt':
      return 'Speaking Studio';
    case 'vocab_quiz':
      return 'Vocabulary Quiz';
    case 'mock_test':
      return 'Mini Mock Test';
    default:
      return moduleType;
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}
