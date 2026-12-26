import type { AppView, PracticeModuleType } from '../types';

export type GuideSkillId = PracticeModuleType | 'vocabulary';

export interface ScoreBandTip {
  band: string;
  label: string;
  goal: string;
  actions: string[];
}

export interface ModuleImprovementGuide {
  id: GuideSkillId;
  title: string;
  subscores: string;
  summary: string;
  dailyFormula: string;
  mistakes: string[];
  bands: ScoreBandTip[];
}

export interface StudyTask {
  id: string;
  label: string;
  minutes: number;
  targetView: AppView;
  targetModule?: PracticeModuleType;
}

export interface StudyPhase {
  id: string;
  title: string;
  focus: string;
  dailyTarget: string;
  tasks: StudyTask[];
}

export interface StudyPlan {
  id: '2w' | '4w' | '7w' | '12w';
  shortLabel: string;
  title: string;
  durationLabel: string;
  dailyMinutes: string;
  bestFor: string;
  overview: string;
  expectedGain: string;
  phases: StudyPhase[];
}

export const MODULE_IMPROVEMENT_GUIDES: Record<GuideSkillId, ModuleImprovementGuide> = {
  read_select: {
    id: 'read_select',
    title: 'Read & Select',
    subscores: 'Literacy · Comprehension',
    summary:
      'Rewards instant recognition of genuine English spelling and morphology. Pseudo-words imitate real prefixes, roots, and suffixes with one deliberate letter flaw.',
    dailyFormula: '5 min: Complete 2 sets → write down every missed word + its correct spelling twice.',
    mistakes: [
      'Guessing quickly on unfamiliar endings (-ent vs. -ant, -ible vs. -able).',
      'Clicking words that merely "sound right" when read aloud instead of checking exact letters.',
      'Over-selecting distractors when unsure — false positives hurt your score directly.',
    ],
    bands: [
      {
        band: '10–60',
        label: 'Foundation',
        goal: 'Build instant confidence with the top 1,500 everyday English words.',
        actions: [
          'Review common nouns, verbs, and adjectives in sets of 20 each day.',
          'Practice spelling aloud so you notice missing or extra vowels immediately.',
          'Use Yes / No mode to train calm single-word focus without rushing.',
        ],
      },
      {
        band: '65–100',
        label: 'Intermediate',
        goal: 'Eliminate common double-letter and vowel-swap mistakes.',
        actions: [
          'Drill frequent double-consonant words (accommodate, accessible, occurrence, collaborate).',
          'Keep a personal list of "-ible / -able" and "-ent / -ant" pairs.',
          'Aim for 80%+ accuracy before worrying about speed.',
        ],
      },
      {
        band: '105–130',
        label: 'High-Band',
        goal: 'Spot subtle academic pseudo-words under time pressure.',
        actions: [
          'Study B2/C1 Academic Word List families (root + noun + verb + adjective + adverb).',
          'Verify whether an ending actually attaches to that root in real English.',
          'Stay strictly accurate: leave doubtful hybrid words unselected.',
        ],
      },
      {
        band: '135–160',
        label: 'Mastery',
        goal: 'Achieve rapid, near-perfect recognition across C1–C2 vocabulary.',
        actions: [
          'Read quality journalism, university abstracts, and nonfiction essays daily to expose your eye to rare spellings.',
          'Review low-frequency adjectives and adverbs (meticulous, ambiguous, simultaneously, mitigate).',
          'Maintain calm pacing so you never miss a final silent "-e" or transposed vowel.',
        ],
      },
    ],
  },
  fill_blanks: {
    id: 'fill_blanks',
    title: 'Fill in the Blanks (Read & Complete)',
    subscores: 'Literacy · Comprehension',
    summary:
      'Tests grammar, reading context, and exact spelling at the same time. Read the entire passage once before filling your first letter.',
    dailyFormula: '8 min: Complete 2 C-test passages → review grammar endings (-ed, -ing, -s, -ly).',
    mistakes: [
      'Typing letters before reading the end of the sentence for tense and plural clues.',
      'Leaving simple short function words (the, of, to, for, in, that) with typos.',
      'Counting the wrong number of boxes and accidentally forgetting an ending letter.',
    ],
    bands: [
      {
        band: '10–60',
        label: 'Foundation',
        goal: 'Fill short core grammar words and basic verb forms accurately.',
        actions: [
          'Start with the easiest short blanks first to build sentence meaning around harder words.',
          'Check whether the blank sits after "a/an", "to", "will", or a plural subject.',
          'Practice everyday present simple and past simple verb endings (-s, -ed).',
        ],
      },
      {
        band: '65–100',
        label: 'Intermediate',
        goal: 'Use surrounding context clues to identify parts of speech immediately.',
        actions: [
          'Before typing, ask: does this slot need a noun, verb, adjective, or adverb?',
          'Notice collocations (make progress, pay attention, play a role, take part).',
          'Use meaning hints only after trying each blank once on your own.',
        ],
      },
      {
        band: '105–130',
        label: 'High-Band',
        goal: 'Nail exact suffixes and academic words inside dense paragraphs.',
        actions: [
          'Master productive suffixes (-tion, -ment, -able, -ive, -ize, -ously).',
          'Re-read the whole finished passage silently to catch awkward grammar or subject-verb mismatches.',
          'Reserve the final 25 seconds specifically for proofreading every completed word.',
        ],
      },
      {
        band: '135–160',
        label: 'Mastery',
        goal: 'Complete nuanced C1/C2 academic prose effortlessly with zero careless slips.',
        actions: [
          'Read scientific and humanities summaries and mentally predict masked word endings.',
          'Double-check subtle academic distinctions (affect/effect, economic/economical, continuous/continual).',
          'Train typing flow with one letter per square so you finish early with time to verify.',
        ],
      },
    ],
  },
  listen_type: {
    id: 'listen_type',
    title: 'Listen & Type',
    subscores: 'Comprehension · Conversation',
    summary:
      'Rewards short-term auditory memory, recognition of connected speech, and accurate spelling under a three-replay limit.',
    dailyFormula: '7 min: Practice 4 sentences → compare every missed ending word-by-word.',
    mistakes: [
      'Spending all 3 replays immediately before typing anything on screen.',
      'Missing quiet grammar words ("a", "the", "to", "in") and soft plural or past endings (-s, -ed).',
      'Skipping capitalization at the start of the sentence or missing final punctuation.',
    ],
    bands: [
      {
        band: '10–60',
        label: 'Foundation',
        goal: 'Catch main subject, verb, and object clearly on the first play.',
        actions: [
          'Listen at 0.75x slower speed first to hear clear word boundaries.',
          'Use Play 1 to type the main words you hear; use Replays 2 & 3 to fill the gaps.',
          'Practice simple 6–9 word sentences every day until your ears relax.',
        ],
      },
      {
        band: '65–100',
        label: 'Intermediate',
        goal: 'Hear linked words, contractions, and unstressed syllables reliably.',
        actions: [
          'Shadow short English sentences out loud to internalize natural sentence stress.',
          'Verify every verb for third-person "-s" or past tense "-ed" during your final check.',
          'Review weak forms ("to" sounding like /tə/, "of" like /əv/, "and" like /ən/).',
        ],
      },
      {
        band: '105–130',
        label: 'High-Band',
        goal: 'Transcribe full academic sentences accurately at natural speed.',
        actions: [
          'Stop relying on slow speed — force normal speed (1.0x) on all 3 replays.',
          'Hold the clause in short-term memory in chunks of 4–5 words rather than letter-by-letter.',
          'Check spelling of multi-syllable words (alternative, sustainable, infrastructure, consistent).',
        ],
      },
      {
        band: '135–160',
        label: 'Mastery',
        goal: 'Capture complex multi-clause sentences with flawless punctuation and spelling.',
        actions: [
          'Listen to academic podcasts or university lectures and transcribe 30-second clips verbatim.',
          'Watch for introductory clause commas ("Although urban expansion appears inevitable, ...").',
          'Always leave 10 seconds at the end to proofread every single letter and apostrophe.',
        ],
      },
    ],
  },
  write_photo: {
    id: 'write_photo',
    title: 'Write About the Photo',
    subscores: 'Literacy · Production',
    summary:
      'Rewards clear, accurate, vivid description inside a tight 60-second clock. Quality + well-developed detail beats rushing a messy paragraph.',
    dailyFormula: '6 min: Write 1 timed 60s description → compare with sample → rewrite 2 stronger sentences.',
    mistakes: [
      'Writing only one short generic sentence ("There is a market with people.").',
      'Speculating wildly about unseen backstories instead of describing observable details.',
      'Finishing at 0:00 with typos, missing periods, or uncapitalized sentence starts.',
    ],
    bands: [
      {
        band: '10–60',
        label: 'Foundation',
        goal: 'Write 2 clear, grammatically correct sentences every time.',
        actions: [
          'Use a reliable frame: "This photo shows [who/what] in [where]. They are [action-ing]..."',
          'Stick to simple present continuous ("is holding", "are sitting") for actions happening now.',
          'Aim for 20–30 clean words with zero missing periods or capital letters.',
        ],
      },
      {
        band: '65–100',
        label: 'Intermediate',
        goal: 'Expand to 35–50 words using foreground, background, and weather/lighting.',
        actions: [
          'Use position phrases: "in the foreground", "behind them", "on the right side".',
          'Replace basic adjectives ("good", "nice", "big") with concrete details ("wooden", "crowded", "bright").',
          'Stop typing with 8–10 seconds left to check spelling and verb agreement.',
        ],
      },
      {
        band: '105–130',
        label: 'High-Band',
        goal: 'Craft 50–75 cohesive words with varied sentence structures.',
        actions: [
          'Combine clauses smoothly using "while", "as", "meanwhile", and relative clauses ("who", "which").',
          'Add one closing sentence summarizing the mood or purpose of the scene.',
          'Weave in 2–3 precise B2/C1 words (bustling, abundant, focused, tranquil, artisan).',
        ],
      },
      {
        band: '135–160',
        label: 'Mastery',
        goal: 'Produce effortless, publication-clear visual prose within 60 seconds.',
        actions: [
          'Vary sentence openings — start with prepositional phrases, participles, or concrete nouns.',
          'Eliminate wordy fillers and choose crisp verbs (glides, leans, shelters, conveys, preserves).',
          'Proofread for exact article usage (a/an/the), prepositions, and comma placement under pressure.',
        ],
      },
    ],
  },
  speak_prompt: {
    id: 'speak_prompt',
    title: 'Speaking Studio (Cue Card & Photo)',
    subscores: 'Conversation · Production',
    summary:
      'Assesses fluency, clarity, vocabulary range, grammar, and task relevance. Speaking smoothly for 50–80 seconds outweighs using rare words awkwardly.',
    dailyFormula: '8 min: Record 1 response → replay audio → notice fillers & re-record a cleaner version.',
    mistakes: [
      'Stopping after 20 seconds when you still have plenty of clock left.',
      'Filling pauses with repeated "um", "uh", or long silent gaps.',
      'Reading memorized templates robotically instead of directly answering every bullet point.',
    ],
    bands: [
      {
        band: '10–60',
        label: 'Foundation',
        goal: 'Speak continuously for 30+ seconds with understandable pronunciation.',
        actions: [
          'Answer every question simply: What? Where? Who? Why? Give one short example.',
          'Record yourself daily and listen back — noticing hesitation is the fastest way to fix it.',
          'Slow down slightly rather than mumbling quickly through unfamiliar words.',
        ],
      },
      {
        band: '65–100',
        label: 'Intermediate',
        goal: 'Speak naturally for 45–60 seconds with steady 110–130 WPM pacing.',
        actions: [
          'Use natural signposts: "First of all...", "In addition...", "One reason is...", "Overall...".',
          'Replace "um/uh" pauses with a calm half-second breath before starting the next sentence.',
          'Practice describing objects and actions around your room aloud for 2 minutes a day.',
        ],
      },
      {
        band: '105–130',
        label: 'High-Band',
        goal: 'Address every bullet point thoroughly with strong lexical variety.',
        actions: [
          'Structure opinions cleanly: Claim → Concrete example → Brief counterpoint or conclusion.',
          'Target 120–150 WPM with clear word stress and natural rising/falling intonation.',
          'Intentionally incorporate 2–3 high-band verbs/adjectives from Vocabulary Studio per answer.',
        ],
      },
      {
        band: '135–160',
        label: 'Mastery',
        goal: 'Sound articulate, analytical, and spontaneous for the full 90 seconds.',
        actions: [
          'Mix complex clauses effortlessly ("Although initial costs are substantial, the long-term impact...").',
          'Self-correct calmly only when meaning changes — keep your rhythm forward and confident.',
          'Review transcripts to verify minimal filler count and high academic word precision.',
        ],
      },
    ],
  },
  vocabulary: {
    id: 'vocabulary',
    title: 'Vocabulary Studio',
    subscores: 'All 4 Subscores',
    summary:
      'Strong vocabulary raises every single task simultaneously — faster Read & Select, easier Fill in the Blanks, sharper listening, and higher-band writing & speaking.',
    dailyFormula: '10 min: Review 8 flashcards aloud → write 1 personal sentence per new word → quiz once weekly.',
    mistakes: [
      'Memorizing isolated translations without learning collocations or part of speech.',
      'Skipping pronunciation audio — words you cannot pronounce are harder to hear in Listen & Type.',
      'Cramming 50 words in one night instead of reviewing 8–10 words with spaced repetition.',
    ],
    bands: [
      {
        band: '10–60',
        label: 'Foundation',
        goal: 'Lock down core everyday verbs, nouns, adjectives, and connectors.',
        actions: [
          'Master high-frequency B1 words first before jumping to rare C2 terms.',
          'Click the speaker button on every card and repeat the word out loud twice.',
          'Save personal short example sentences about your own daily life.',
        ],
      },
      {
        band: '65–100',
        label: 'Intermediate',
        goal: 'Grow reliable B2 academic and descriptive vocabulary.',
        actions: [
          'Upgrade basic words in pairs: busy → bustling, better → enhance, enough → abundant.',
          'Learn words in families (preserve / preservation, collaborate / collaboration).',
          'Bookmark words you miss inside Read & Select or Fill in the Blanks.',
        ],
      },
      {
        band: '105–130',
        label: 'High-Band',
        goal: 'Use C1 vocabulary accurately inside active speaking and writing.',
        actions: [
          'Study collocations ("mitigate emissions", "foster community", "considerable effort").',
          'Every time you mark a card "Mastered", force yourself to use it in one photo description.',
          'Test recall under pressure with the Quick Quiz mode.',
        ],
      },
      {
        band: '135–160',
        label: 'Mastery',
        goal: 'Command nuanced C1–C2 precision with natural register and zero misuse.',
        actions: [
          'Notice subtle connotation differences (pragmatic vs. practical, tranquil vs. quiet, meticulous vs. careful).',
          'Read long-form articles on economics, science, art, and urban design to reinforce rare words in context.',
          'Maintain spaced reviews weekly so high-band vocabulary stays instantly retrievable on test day.',
        ],
      },
    ],
  },
};

export const STUDY_PLANS: StudyPlan[] = [
  {
    id: '2w',
    shortLabel: '2 Weeks',
    title: 'Two-Week Fast-Track Sprint',
    durationLabel: '14 Days',
    dailyMinutes: '60–75 min / day',
    bestFor: 'Students whose exam is coming up soon and who already have B1+ English basics.',
    overview:
      'High-focus daily execution built around official question formats, timed stamina, spelling accuracy, and speaking confidence — zero fluff.',
    expectedGain: '+10 to +20 points',
    phases: [
      {
        id: '2w_p1',
        title: 'Days 1–4 · Baseline & Rapid Format Mastery',
        focus: 'Diagnose your weakest subscore and eliminate careless timing errors.',
        dailyTarget: '60 min / day',
        tasks: [
          {
            id: '2w_t1',
            label: 'Complete your first 5-stage Mini Mock Test to set a baseline score',
            minutes: 12,
            targetView: 'mock-test',
          },
          {
            id: '2w_t2',
            label: 'Drill Read & Select Sets 1 & 2 (try both Grid and Yes/No modes)',
            minutes: 10,
            targetView: 'practice',
            targetModule: 'read_select',
          },
          {
            id: '2w_t3',
            label: 'Complete Fill in the Blanks passage 1 using one letter per box',
            minutes: 10,
            targetView: 'practice',
            targetModule: 'fill_blanks',
          },
          {
            id: '2w_t4',
            label: 'Bookmark 12 unfamiliar B2/C1 words in Vocabulary Studio',
            minutes: 15,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '2w_p2',
        title: 'Days 5–10 · Active Output & Accuracy Push',
        focus: 'Raise Literacy and Production scores with daily writing, dictation, and speaking.',
        dailyTarget: '75 min / day',
        tasks: [
          {
            id: '2w_t5',
            label: 'Complete 4 Listen & Type sentences at normal speed (1.0x)',
            minutes: 12,
            targetView: 'practice',
            targetModule: 'listen_type',
          },
          {
            id: '2w_t6',
            label: 'Write 2 timed 60-second photo descriptions & compare against samples',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'write_photo',
          },
          {
            id: '2w_t7',
            label: 'Record 2 speaking responses aiming for 60s+ with minimal fillers',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'speak_prompt',
          },
          {
            id: '2w_t8',
            label: 'Score 85%+ on the Vocabulary Quick Quiz',
            minutes: 10,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '2w_p3',
        title: 'Days 11–14 · Full Dress Rehearsal & Rest',
        focus: 'Simulate test pressure, review weak words, and arrive rested.',
        dailyTarget: '45–60 min / day',
        tasks: [
          {
            id: '2w_t9',
            label: 'Retake the 5-stage Mini Mock Test under strict exam silence',
            minutes: 12,
            targetView: 'mock-test',
          },
          {
            id: '2w_t10',
            label: 'Review all saved words & personal example notes in Vocabulary Studio',
            minutes: 15,
            targetView: 'vocabulary',
          },
          {
            id: '2w_t11',
            label: 'Complete 1 final Read & Select set + 1 calm speaking warm-up',
            minutes: 10,
            targetView: 'practice',
            targetModule: 'read_select',
          },
        ],
      },
    ],
  },
  {
    id: '4w',
    shortLabel: '1 Month',
    title: 'One-Month Balanced Preparation',
    durationLabel: '4 Weeks (30 Days)',
    dailyMinutes: '40–50 min / day',
    bestFor: 'Most DET candidates aiming for 110–135 with steady, sustainable daily habits.',
    overview:
      'Alternates comprehension drills with active speaking and writing while growing a high-band vocabulary bank with spaced repetition.',
    expectedGain: '+15 to +25 points',
    phases: [
      {
        id: '4w_p1',
        title: 'Week 1 · Diagnostics & Core Foundations',
        focus: 'Learn every question rule, set your target score, and establish your daily habit.',
        dailyTarget: '40 min / day',
        tasks: [
          {
            id: '4w_t1',
            label: 'Set your target DET score and daily minutes on Progress',
            minutes: 5,
            targetView: 'progress',
          },
          {
            id: '4w_t2',
            label: 'Take an initial baseline Mini Mock Test',
            minutes: 12,
            targetView: 'mock-test',
          },
          {
            id: '4w_t3',
            label: 'Complete Read & Select Set 1 and read the 0–160 guide',
            minutes: 12,
            targetView: 'practice',
            targetModule: 'read_select',
          },
          {
            id: '4w_t4',
            label: 'Study 8 B2 flashcards aloud with personal notes',
            minutes: 12,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '4w_p2',
        title: 'Week 2 · Spelling, Cloze & Auditory Precision',
        focus: 'Target Literacy and Comprehension by sharpening listening and letter-by-letter accuracy.',
        dailyTarget: '45 min / day',
        tasks: [
          {
            id: '4w_t5',
            label: 'Finish all 3 Fill in the Blanks passages (re-attempt below 80%)',
            minutes: 18,
            targetView: 'practice',
            targetModule: 'fill_blanks',
          },
          {
            id: '4w_t6',
            label: 'Practice 5 Listen & Type sentences and log missed endings',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'listen_type',
          },
          {
            id: '4w_t7',
            label: 'Study 10 C1 vocabulary words focusing on collocations',
            minutes: 15,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '4w_p3',
        title: 'Week 3 · High-Band Writing & Speaking Fluency',
        focus: 'Boost Production and Conversation with timed descriptions and vocal playback.',
        dailyTarget: '50 min / day',
        tasks: [
          {
            id: '4w_t8',
            label: 'Complete all 4 Write About the Photo prompts (aim for 50–75 words)',
            minutes: 20,
            targetView: 'practice',
            targetModule: 'write_photo',
          },
          {
            id: '4w_t9',
            label: 'Record 3 Read Then Speak + 2 Speak About the Photo answers',
            minutes: 20,
            targetView: 'practice',
            targetModule: 'speak_prompt',
          },
          {
            id: '4w_t10',
            label: 'Complete a Vocabulary Quick Quiz check-in',
            minutes: 10,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '4w_p4',
        title: 'Week 4 · Timed Simulation & Final Polish',
        focus: 'Lock in speed, verify your progress dashboard, and remove weak spots.',
        dailyTarget: '40 min / day',
        tasks: [
          {
            id: '4w_t11',
            label: 'Take 2 full Mini Mock Tests spaced 3 days apart',
            minutes: 24,
            targetView: 'mock-test',
          },
          {
            id: '4w_t12',
            label: 'Target your lowest subscore with 2 extra focused drills',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'fill_blanks',
          },
          {
            id: '4w_t13',
            label: 'Review mastered words and verify readiness on Progress',
            minutes: 10,
            targetView: 'progress',
          },
        ],
      },
    ],
  },
  {
    id: '7w',
    shortLabel: '7 Weeks',
    title: 'Seven-Week Deep Skill Builder',
    durationLabel: '7 Weeks (49 Days)',
    dailyMinutes: '30–40 min / day',
    bestFor: 'Learners aiming to jump +25 to +35 points steadily without burning out.',
    overview:
      'Dedicates one clear theme to each week so vocabulary, grammar intuition, listening accuracy, writing structure, and spoken rhythm all compound.',
    expectedGain: '+25 to +35 points',
    phases: [
      {
        id: '7w_p1',
        title: 'Weeks 1–2 · Vocabulary Depth & Recognition',
        focus: 'Build strong B2/C1 recognition across every core academic topic.',
        dailyTarget: '30 min / day',
        tasks: [
          {
            id: '7w_t1',
            label: 'Take your Week 1 baseline Mini Mock Test',
            minutes: 12,
            targetView: 'mock-test',
          },
          {
            id: '7w_t2',
            label: 'Study all 28 core Vocabulary Studio cards with pronunciation audio',
            minutes: 20,
            targetView: 'vocabulary',
          },
          {
            id: '7w_t3',
            label: 'Master Read & Select Sets 1–3 with 85%+ accuracy',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'read_select',
          },
        ],
      },
      {
        id: '7w_p2',
        title: 'Weeks 3–4 · Grammar Control & Listening Stamina',
        focus: 'Solidify contextual spelling and real-time auditory transcription.',
        dailyTarget: '35 min / day',
        tasks: [
          {
            id: '7w_t4',
            label: 'Complete all Fill in the Blanks passages without meaning hints',
            minutes: 18,
            targetView: 'practice',
            targetModule: 'fill_blanks',
          },
          {
            id: '7w_t5',
            label: 'Transcribe all 8 Listen & Type sentences at normal speed',
            minutes: 20,
            targetView: 'practice',
            targetModule: 'listen_type',
          },
          {
            id: '7w_t6',
            label: 'Review saved words and take the Vocabulary Quick Quiz',
            minutes: 10,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '7w_p3',
        title: 'Weeks 5–6 · Production Mastery (Writing & Speaking)',
        focus: 'Move from short basic answers to natural, cohesive C1-level output.',
        dailyTarget: '40 min / day',
        tasks: [
          {
            id: '7w_t7',
            label: 'Write all 4 photo descriptions using 3+ target academic words each',
            minutes: 20,
            targetView: 'practice',
            targetModule: 'write_photo',
          },
          {
            id: '7w_t8',
            label: 'Record all 4 cue cards + 2 photo speaking prompts aiming for 125–145 WPM',
            minutes: 25,
            targetView: 'practice',
            targetModule: 'speak_prompt',
          },
          {
            id: '7w_t9',
            label: 'Audit your progress trends and adjust weak areas',
            minutes: 8,
            targetView: 'progress',
          },
        ],
      },
      {
        id: '7w_p4',
        title: 'Week 7 · Peak Exam Readiness',
        focus: 'Rehearse calmly under realistic timing and consolidate high-band habits.',
        dailyTarget: '30 min / day',
        tasks: [
          {
            id: '7w_t10',
            label: 'Complete a full Mini Mock Test and compare with your Week 1 score',
            minutes: 12,
            targetView: 'mock-test',
          },
          {
            id: '7w_t11',
            label: 'Final drill: 1 Fill in the Blanks + 2 Listen & Type + 1 speaking warm-up',
            minutes: 18,
            targetView: 'practice',
            targetModule: 'listen_type',
          },
        ],
      },
    ],
  },
  {
    id: '12w',
    shortLabel: '12 Weeks',
    title: 'Zero to 160 Comprehensive Roadmap',
    durationLabel: '12 Weeks (3 Months)',
    dailyMinutes: '25–35 min / day',
    bestFor: 'Beginners building from scratch or ambitious candidates targeting 135–160.',
    overview:
      'A patient three-month progression taking you from basic word recognition and simple sentences all the way to C1/C2 academic precision.',
    expectedGain: '+35 to +60 points',
    phases: [
      {
        id: '12w_p1',
        title: 'Weeks 1–3 · Stage 1: Foundation (10 → 60)',
        focus: 'Build calm familiarity with English spelling, short listening sentences, and everyday output.',
        dailyTarget: '25 min / day',
        tasks: [
          {
            id: '12w_t1',
            label: 'Use Read & Select Yes/No mode for clear single-word spelling focus',
            minutes: 10,
            targetView: 'practice',
            targetModule: 'read_select',
          },
          {
            id: '12w_t2',
            label: 'Practice Listen & Type items 1–3 using slower speed (0.75x) first',
            minutes: 10,
            targetView: 'practice',
            targetModule: 'listen_type',
          },
          {
            id: '12w_t3',
            label: 'Start Vocabulary Studio B2 cards — listen and repeat each word aloud',
            minutes: 10,
            targetView: 'vocabulary',
          },
        ],
      },
      {
        id: '12w_p2',
        title: 'Weeks 4–6 · Stage 2: Intermediate (65 → 100)',
        focus: 'Unlock grammar clues, longer listening recall, and multi-sentence writing.',
        dailyTarget: '30 min / day',
        tasks: [
          {
            id: '12w_t4',
            label: 'Work through Fill in the Blanks using hints only on your second pass',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'fill_blanks',
          },
          {
            id: '12w_t5',
            label: 'Draft 40+ word photo descriptions covering foreground & background',
            minutes: 12,
            targetView: 'practice',
            targetModule: 'write_photo',
          },
          {
            id: '12w_t6',
            label: 'Speak for 45+ seconds steadily on Read Then Speak cue cards',
            minutes: 12,
            targetView: 'practice',
            targetModule: 'speak_prompt',
          },
        ],
      },
      {
        id: '12w_p3',
        title: 'Weeks 7–9 · Stage 3: High-Band (105 → 130)',
        focus: 'Introduce C1 academic words, natural connectors, and normal-speed transcription.',
        dailyTarget: '35 min / day',
        tasks: [
          {
            id: '12w_t7',
            label: 'Master all C1 Vocabulary Studio cards and write personal example notes',
            minutes: 15,
            targetView: 'vocabulary',
          },
          {
            id: '12w_t8',
            label: 'Complete Listen & Type items 4–8 strictly at 1.0x speed',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'listen_type',
          },
          {
            id: '12w_t9',
            label: 'Run a midpoint Mini Mock Test and log scores in Progress',
            minutes: 12,
            targetView: 'mock-test',
          },
        ],
      },
      {
        id: '12w_p4',
        title: 'Weeks 10–12 · Stage 4: Mastery (135 → 160)',
        focus: 'Polish C2 precision, zero careless slips, and articulate 90-second speaking stamina.',
        dailyTarget: '35 min / day',
        tasks: [
          {
            id: '12w_t10',
            label: 'Drill C2 Read & Select Set 3 and C2 Vocabulary cards to perfection',
            minutes: 15,
            targetView: 'vocabulary',
          },
          {
            id: '12w_t11',
            label: 'Write photo descriptions targeting 65+ crisp words with zero mechanics errors',
            minutes: 15,
            targetView: 'practice',
            targetModule: 'write_photo',
          },
          {
            id: '12w_t12',
            label: 'Record full 60–90s analytical speaking answers & run final mock tests',
            minutes: 20,
            targetView: 'mock-test',
          },
        ],
      },
    ],
  },
];
