import type { AppView, CefrLevel, PracticeModuleType } from '../types';
import type { VideoSkillKey } from '../data/videoTutorials';
export {
  DIAGNOSTIC_CTEST_BLANKS,
  DIAGNOSTIC_CTEST_SEGMENTS,
  DIAGNOSTIC_READING_PASSAGE_AFTER,
  DIAGNOSTIC_READING_PASSAGE_BEFORE,
  DIAGNOSTIC_READING_PASSAGE_FULL,
  DIAGNOSTIC_READING_QUESTIONS,
  DIAGNOSTIC_WORDS,
  DIAGNOSTIC_WRITING_PROMPT,
  DIAGNOSTIC_WRITING_SECONDS,
  type DiagnosticCBlank,
  type DiagnosticReadingQuestion,
} from './diagnosticData';

export interface DiagnosticGoals {
  targetScore: number;
  remainingDays: number;
  dailyHours: number;
}

export interface DiagnosticSubmission {
  goals: DiagnosticGoals;
  cTestAnswers: Record<string, string>;
  selectedWords: Record<string, boolean>;
  readingAnswers: Record<string, number>;
  writingSample: string;
}

export interface DiagnosticWeakness {
  area: string;
  detail: string;
  fix: string;
  skillKey: VideoSkillKey;
}

export interface GeneratedPlanTask {
  id: string;
  minutes: number;
  title: string;
  detail: string;
  targetView: AppView;
  targetModule?: PracticeModuleType;
  videoSkillKey: VideoSkillKey;
}

export interface GeneratedPlanBlock {
  id: string;
  label: string;
  focus: string;
  totalMinutes: number;
  videoSkillKey: VideoSkillKey;
  videoWhy: string;
  tasks: GeneratedPlanTask[];
}

export interface GeneratedStudyPlan {
  mode: 'daily' | 'weekly';
  daysRemaining: number;
  dailyMinutes: number;
  targetScore: number;
  scoreGap: number;
  weakestSkill: string;
  summary: string;
  blocks: GeneratedPlanBlock[];
  firstTask: GeneratedPlanTask;
}

export interface DiagnosticReport {
  overallMid: number;
  overallRange: string;
  cefr: CefrLevel | 'A2';
  literacy: number;
  comprehension: number;
  conversation: number;
  production: number;
  cTestCorrect: number;
  cTestTotal: number;
  readSelectCorrect: number;
  readSelectTotal: number;
  readingCorrect: number;
  readingTotal: number;
  writingWordCount: number;
  writingDetScore: number;
  writingFeedback: string;
  strengths: string[];
  weaknesses: DiagnosticWeakness[];
  missedCTestWords: string[];
  missedSelectWords: string[];
  plan: GeneratedStudyPlan;
  evaluatedBy: 'gemini' | 'local';
}

const VALID_VIDEO_SKILLS: Set<VideoSkillKey> = new Set([
  'fill_blanks',
  'read_select',
  'interactive_reading',
  'write_photo',
  'writing_sample',
  'speak_prompt',
  'listen_type',
  'vocabulary',
]);

function skillToTarget(skill: VideoSkillKey): {
  targetView: AppView;
  targetModule?: PracticeModuleType;
  label: string;
} {
  switch (skill) {
    case 'fill_blanks':
      return { targetView: 'practice', targetModule: 'fill_blanks', label: 'Read & Complete (C-Tests)' };
    case 'read_select':
      return { targetView: 'practice', targetModule: 'read_select', label: 'Read & Select' };
    case 'listen_type':
      return { targetView: 'practice', targetModule: 'listen_type', label: 'Listen & Type' };
    case 'write_photo':
      return { targetView: 'practice', targetModule: 'write_photo', label: 'Write About the Photo' };
    case 'writing_sample':
      return { targetView: 'practice', targetModule: 'write_photo', label: 'Writing Practice' };
    case 'speak_prompt':
      return { targetView: 'practice', targetModule: 'speak_prompt', label: 'Speaking Studio' };
    case 'vocabulary':
      return { targetView: 'vocabulary', label: 'Vocabulary Studio' };
    case 'interactive_reading':
    default:
      return { targetView: 'practice', targetModule: 'fill_blanks', label: 'Interactive Reading & C-Tests' };
  }
}

export function normalizeVideoSkill(raw?: string): VideoSkillKey {
  if (raw && VALID_VIDEO_SKILLS.has(raw as VideoSkillKey)) {
    return raw as VideoSkillKey;
  }
  return 'interactive_reading';
}

/**
 * Rebuilds the schedule blocks locally when the user adjusts target score, days, or daily hours
 * without needing to retake the diagnostic test.
 */
export function buildPersonalizedStudyPlan(
  goals: DiagnosticGoals,
  subscores: {
    literacy: number;
    comprehension: number;
    conversation: number;
    production: number;
    overallMid: number;
  },
  cTestPct: number,
  readSelectPct: number,
  readingPct: number,
  writingScore: number,
  customSummary?: string
): GeneratedStudyPlan {
  const dailyMinutes = Math.max(20, Math.round(goals.dailyHours * 60));
  const scoreGap = goals.targetScore - subscores.overallMid;

  const skillWeights: Array<{
    key: VideoSkillKey;
    label: string;
    weight: number;
    targetView: AppView;
    targetModule?: PracticeModuleType;
    videoWhy: string;
    action: (mins: number) => string;
  }> = [
    {
      key: 'fill_blanks',
      label: 'Read & Complete (C-Tests)',
      weight: Math.max(10, 118 - cTestPct),
      targetView: 'practice',
      targetModule: 'fill_blanks',
      videoWhy: 'Watch Teacher Luke break down tough C-test word endings and context clues.',
      action: (m) => `Complete ${Math.max(1, Math.round(m / 6))} C-test passages checking suffixes & tense`,
    },
    {
      key: 'read_select',
      label: 'Read & Select',
      weight: Math.max(10, 115 - readSelectPct),
      targetView: 'practice',
      targetModule: 'read_select',
      videoWhy: 'Spot vowel swaps and fake endings faster with Arno’s Read & Select masterclass.',
      action: (m) => `Drill ${Math.max(1, Math.round(m / 5))} timed word sets (real vs. plausible fake words)`,
    },
    {
      key: 'interactive_reading',
      label: 'Interactive Reading',
      weight: Math.max(10, 112 - readingPct),
      targetView: 'practice',
      targetModule: 'fill_blanks',
      videoWhy: 'Learn how contrast words guide fill-in-the-blank and main idea choices.',
      action: (m) => `Practice ${Math.max(1, Math.round(m / 8))} passage drills paying attention to "Although / While"`,
    },
    {
      key: 'vocabulary',
      label: 'Academic Vocabulary',
      weight: Math.max(12, 110 - Math.round((readSelectPct + readingPct) / 2)),
      targetView: 'vocabulary',
      videoWhy: 'Lock in spelling precision for high-value academic words that raise Literacy.',
      action: (m) => `Review ${Math.max(6, Math.round(m * 0.6))} flashcards aloud + write personal notes`,
    },
    {
      key: 'writing_sample',
      label: 'Writing Sample & Photo Writing',
      weight: Math.max(12, 125 - Math.round((writingScore / 150) * 100)),
      targetView: 'practice',
      targetModule: 'write_photo',
      videoWhy: 'Follow Teacher Luke’s full writing framework for cohesive, high-scoring responses.',
      action: (m) => `Write ${Math.max(1, Math.round(m / 8))} timed responses with clear transitions & proofreading`,
    },
    {
      key: 'listen_type',
      label: 'Listen & Type',
      weight: Math.max(10, 108 - Math.round((subscores.comprehension / 150) * 100)),
      targetView: 'practice',
      targetModule: 'listen_type',
      videoWhy: 'Pair core comprehension strategies with careful punctuation and plural endings.',
      action: (m) => `Transcribe ${Math.max(2, Math.round(m / 4))} spoken sentences checking past/plural endings`,
    },
    {
      key: 'speak_prompt',
      label: 'Speaking Studio',
      weight: Math.max(12, 112 - Math.round((subscores.conversation / 150) * 100)),
      targetView: 'practice',
      targetModule: 'speak_prompt',
      videoWhy: 'Use Teacher Luke’s speaking course templates to stay fluent past 60 seconds.',
      action: (m) => `Record ${Math.max(1, Math.round(m / 10))} timed speaking answers aiming for 60s+ natural flow`,
    },
  ];

  const ranked = [...skillWeights].sort((a, b) => b.weight - a.weight);
  const weakestSkill = ranked[0].label;

  const allocateTasks = (blockTag: string, pickIndexes: number[]): GeneratedPlanTask[] => {
    const chosen = pickIndexes.map((idx) => ranked[idx % ranked.length]);
    const totalW = chosen.reduce((acc, s) => acc + s.weight, 0);
    let remaining = dailyMinutes;

    return chosen.map((skill, tIdx) => {
      const isLast = tIdx === chosen.length - 1;
      const share = isLast
        ? Math.max(5, remaining)
        : Math.max(5, Math.round(((skill.weight / totalW) * dailyMinutes) / 5) * 5);
      remaining -= share;
      return {
        id: `${blockTag}_t${tIdx}`,
        minutes: share,
        title: `${share} min · ${skill.label}`,
        detail: skill.action(share),
        targetView: skill.targetView,
        targetModule: skill.targetModule,
        videoSkillKey: skill.key,
      };
    });
  };

  const mode: 'daily' | 'weekly' = goals.remainingDays <= 14 ? 'daily' : 'weekly';
  const blocks: GeneratedPlanBlock[] = [];

  if (mode === 'daily') {
    const dayCount = Math.max(1, Math.min(14, goals.remainingDays));
    for (let d = 1; d <= dayCount; d += 1) {
      let focus = `Prioritize ${ranked[0].label} & ${ranked[1].label}`;
      let videoSkill = ranked[0];
      let tasks: GeneratedPlanTask[];

      if (d === dayCount) {
        focus = 'Final light rehearsal & test-day confidence';
        videoSkill = ranked[0];
        const mockMins = Math.max(10, Math.round(dailyMinutes * 0.45));
        const reviewMins = Math.max(5, dailyMinutes - mockMins);
        tasks = [
          {
            id: `d${d}_t0`,
            minutes: mockMins,
            title: `${mockMins} min · Mini Mock Test`,
            detail: 'Run one calm 5-stage rehearsal under quiet exam conditions',
            targetView: 'mock-test',
            videoSkillKey: ranked[0].key,
          },
          {
            id: `d${d}_t1`,
            minutes: reviewMins,
            title: `${reviewMins} min · Saved Vocabulary Review`,
            detail: 'Skim bookmarked words and rest early before test day',
            targetView: 'vocabulary',
            videoSkillKey: 'vocabulary',
          },
        ];
      } else if (d % 4 === 0) {
        focus = 'Checkpoint simulation & targeted review';
        videoSkill = ranked[Math.min(1, ranked.length - 1)];
        const mockMins = Math.max(12, Math.round(dailyMinutes * 0.35));
        const weakMins = Math.max(5, Math.round((dailyMinutes - mockMins) * 0.55));
        const vocabMins = Math.max(5, dailyMinutes - mockMins - weakMins);
        tasks = [
          {
            id: `d${d}_t0`,
            minutes: mockMins,
            title: `${mockMins} min · Mini Mock Test`,
            detail: 'Measure gains across Literacy, Comprehension, Conversation & Production',
            targetView: 'mock-test',
            videoSkillKey: videoSkill.key,
          },
          {
            id: `d${d}_t1`,
            minutes: weakMins,
            title: `${weakMins} min · ${ranked[0].label}`,
            detail: ranked[0].action(weakMins),
            targetView: ranked[0].targetView,
            targetModule: ranked[0].targetModule,
            videoSkillKey: ranked[0].key,
          },
          {
            id: `d${d}_t2`,
            minutes: vocabMins,
            title: `${vocabMins} min · Vocabulary Studio`,
            detail: 'Save missed words from today and review pronunciation',
            targetView: 'vocabulary',
            videoSkillKey: 'vocabulary',
          },
        ];
      } else {
        const rotation =
          d % 3 === 1 ? [0, 1, 2] : d % 3 === 2 ? [0, 4, 5] : [1, 4, 6];
        videoSkill = ranked[rotation[0] % ranked.length];
        focus =
          d % 3 === 1
            ? `Accuracy focus: ${ranked[0].label} + recognition`
            : d % 3 === 2
              ? 'Active production: Writing & auditory precision'
              : 'Fluency focus: Speaking stamina & speed';
        tasks = allocateTasks(`d${d}`, rotation);
      }

      blocks.push({
        id: `day_${d}`,
        label: `Day ${d}`,
        focus,
        totalMinutes: dailyMinutes,
        videoSkillKey: videoSkill.key,
        videoWhy: videoSkill.videoWhy,
        tasks,
      });
    }
  } else {
    const weekCount = Math.max(2, Math.min(16, Math.ceil(goals.remainingDays / 7)));
    for (let w = 1; w <= weekCount; w += 1) {
      let focus = `Build core accuracy in ${ranked[0].label}`;
      let videoSkill = ranked[0];
      let tasks: GeneratedPlanTask[];

      if (w === weekCount) {
        focus = 'Final simulation & peak readiness polish';
        videoSkill = ranked.find((r) => r.key === 'speak_prompt') || ranked[0];
        const mockMins = Math.max(12, Math.round(dailyMinutes * 0.4));
        const weakMins = Math.max(5, Math.round((dailyMinutes - mockMins) * 0.6));
        const vocabMins = Math.max(5, dailyMinutes - mockMins - weakMins);
        tasks = [
          {
            id: `w${w}_t0`,
            minutes: mockMins,
            title: `${mockMins} min/day · Timed Mock Rehearsals`,
            detail: 'Complete 2 full 5-stage Mini Mock Tests spaced 2–3 days apart',
            targetView: 'mock-test',
            videoSkillKey: 'speak_prompt',
          },
          {
            id: `w${w}_t1`,
            minutes: weakMins,
            title: `${weakMins} min/day · ${ranked[0].label}`,
            detail: ranked[0].action(weakMins),
            targetView: ranked[0].targetView,
            targetModule: ranked[0].targetModule,
            videoSkillKey: ranked[0].key,
          },
          {
            id: `w${w}_t2`,
            minutes: vocabMins,
            title: `${vocabMins} min/day · Final Word Review`,
            detail: 'Consolidate bookmarked words and rest well before test day',
            targetView: 'vocabulary',
            videoSkillKey: 'vocabulary',
          },
        ];
      } else if (w === 1) {
        focus = `Foundation & fixing ${ranked[0].label}`;
        videoSkill = ranked[0];
        tasks = allocateTasks(`w${w}`, [0, 1, 3]);
      } else if (w % 3 === 2) {
        focus = 'Active Writing & Listening precision';
        videoSkill = ranked.find((r) => r.key === 'writing_sample') || ranked[1];
        tasks = allocateTasks(`w${w}`, [4, 5, 0]);
      } else if (w % 3 === 0) {
        focus = 'Speaking fluency & reading inference';
        videoSkill = ranked.find((r) => r.key === 'speak_prompt') || ranked[2];
        tasks = allocateTasks(`w${w}`, [6, 2, 4]);
      } else {
        focus = `Balanced speed push targeting ${goals.targetScore}+`;
        videoSkill = ranked.find((r) => r.key === 'interactive_reading') || ranked[0];
        tasks = allocateTasks(`w${w}`, [0, 2, 6]);
      }

      blocks.push({
        id: `week_${w}`,
        label: `Week ${w}`,
        focus,
        totalMinutes: dailyMinutes,
        videoSkillKey: videoSkill.key,
        videoWhy: videoSkill.videoWhy,
        tasks,
      });
    }
  }

  return {
    mode,
    daysRemaining: goals.remainingDays,
    dailyMinutes,
    targetScore: goals.targetScore,
    scoreGap,
    weakestSkill,
    summary:
      customSummary ||
      `Tailored around ${dailyMinutes} min/day with extra video lessons and drills focused on ${weakestSkill}.`,
    blocks,
    firstTask: blocks[0].tasks[0],
  };
}

export interface ApiEvaluatePayload {
  overallMid: number;
  overallRange: string;
  cefr: CefrLevel | 'A2';
  literacy: number;
  comprehension: number;
  conversation: number;
  production: number;
  cTestCorrect: number;
  cTestTotal: number;
  readSelectCorrect: number;
  readSelectTotal: number;
  readingCorrect: number;
  readingTotal: number;
  writingWordCount: number;
  writingDetScore: number;
  writingFeedback: string;
  strengths: string[];
  weaknesses: Array<{ area: string; detail: string; fix: string; skillKey: string }>;
  missedCTestWords: string[];
  missedSelectWords: string[];
  planSummary: string;
  studyBlocks: Array<{
    label: string;
    focus: string;
    videoSkillKey: string;
    videoWhy: string;
    tasks: Array<{
      minutes: number;
      title: string;
      detail: string;
      skillKey: string;
    }>;
  }>;
}

export async function requestAiDiagnosticEvaluation(
  submission: DiagnosticSubmission
): Promise<DiagnosticReport> {
  const response = await fetch('/api/diagnostic/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(submission),
  });

  let data: ApiEvaluatePayload | { error?: string } | null = null;
  try {
    data = (await response.json()) as ApiEvaluatePayload | { error?: string };
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && 'error' in data && data.error) ||
      `Evaluation failed (HTTP ${response.status}). Please try again.`;
    throw new Error(message);
  }

  const ai = data as ApiEvaluatePayload;
  const dailyMinutes = Math.max(20, Math.round(submission.goals.dailyHours * 60));
  const mode: 'daily' | 'weekly' = submission.goals.remainingDays <= 14 ? 'daily' : 'weekly';

  const normalizedWeaknesses: DiagnosticWeakness[] = (ai.weaknesses || []).slice(0, 4).map((w) => ({
    area: w.area,
    detail: w.detail,
    fix: w.fix,
    skillKey: normalizeVideoSkill(w.skillKey),
  }));

  let blocks: GeneratedPlanBlock[] = [];
  if (Array.isArray(ai.studyBlocks) && ai.studyBlocks.length > 0) {
    blocks = ai.studyBlocks.map((b, bIdx) => {
      const blockVideoSkill = normalizeVideoSkill(b.videoSkillKey);
      const tasks: GeneratedPlanTask[] = (b.tasks || []).map((t, tIdx) => {
        const taskSkill = normalizeVideoSkill(t.skillKey || b.videoSkillKey);
        const target = skillToTarget(taskSkill);
        return {
          id: `ai_b${bIdx}_t${tIdx}`,
          minutes: Math.max(5, Number(t.minutes) || 15),
          title: t.title,
          detail: t.detail,
          targetView: target.targetView,
          targetModule: target.targetModule,
          videoSkillKey: taskSkill,
        };
      });
      return {
        id: `ai_block_${bIdx}`,
        label: b.label,
        focus: b.focus,
        totalMinutes: tasks.reduce((sum, t) => sum + t.minutes, 0) || dailyMinutes,
        videoSkillKey: blockVideoSkill,
        videoWhy: b.videoWhy || 'Watch this targeted lesson before starting your timed practice drills.',
        tasks,
      };
    });
  }

  // Fallback block generation only if AI omitted studyBlocks array
  const cTestPct = Math.round((ai.cTestCorrect / Math.max(1, ai.cTestTotal)) * 100);
  const readSelectPct = Math.round((ai.readSelectCorrect / Math.max(1, ai.readSelectTotal)) * 100);
  const readingPct = Math.round((ai.readingCorrect / Math.max(1, ai.readingTotal)) * 100);

  const plan: GeneratedStudyPlan =
    blocks.length > 0
      ? {
          mode,
          daysRemaining: submission.goals.remainingDays,
          dailyMinutes,
          targetScore: submission.goals.targetScore,
          scoreGap: submission.goals.targetScore - ai.overallMid,
          weakestSkill: normalizedWeaknesses[0]?.area || 'Read & Complete (C-Tests)',
          summary: ai.planSummary || `Personalized roadmap targeting ${submission.goals.targetScore}+.`,
          blocks,
          firstTask: blocks[0].tasks[0] || {
            id: 'fallback_t0',
            minutes: 15,
            title: '15 min · Read & Complete',
            detail: 'Start with a targeted C-test drill.',
            targetView: 'practice',
            targetModule: 'fill_blanks',
            videoSkillKey: 'fill_blanks',
          },
        }
      : buildPersonalizedStudyPlan(
          submission.goals,
          {
            literacy: ai.literacy,
            comprehension: ai.comprehension,
            conversation: ai.conversation,
            production: ai.production,
            overallMid: ai.overallMid,
          },
          cTestPct,
          readSelectPct,
          readingPct,
          ai.writingDetScore,
          ai.planSummary
        );

  return {
    overallMid: ai.overallMid,
    overallRange: ai.overallRange,
    cefr: ai.cefr,
    literacy: ai.literacy,
    comprehension: ai.comprehension,
    conversation: ai.conversation,
    production: ai.production,
    cTestCorrect: ai.cTestCorrect,
    cTestTotal: ai.cTestTotal,
    readSelectCorrect: ai.readSelectCorrect,
    readSelectTotal: ai.readSelectTotal,
    readingCorrect: ai.readingCorrect,
    readingTotal: ai.readingTotal,
    writingWordCount: ai.writingWordCount,
    writingDetScore: ai.writingDetScore,
    writingFeedback: ai.writingFeedback || '',
    strengths: ai.strengths || [],
    weaknesses: normalizedWeaknesses,
    missedCTestWords: ai.missedCTestWords || [],
    missedSelectWords: ai.missedSelectWords || [],
    plan,
    evaluatedBy: 'gemini',
  };
}
