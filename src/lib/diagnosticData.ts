export interface DiagnosticCBlank {
  id: string;
  prefix: string;
  suffix: string;
  fullWord: string;
}

export const DIAGNOSTIC_CTEST_SEGMENTS: Array<
  { kind: 'text'; value: string } | { kind: 'blank'; blank: DiagnosticCBlank }
> = [
  { kind: 'text', value: 'Modern cities increasingly rely on reliable public ' },
  {
    kind: 'blank',
    blank: { id: 'c1', prefix: 'trans', suffix: 'port', fullWord: 'transport' },
  },
  { kind: 'text', value: ' to reduce daily traffic congestion and protect the ' },
  {
    kind: 'blank',
    blank: { id: 'c2', prefix: 'envir', suffix: 'onment', fullWord: 'environment' },
  },
  {
    kind: 'text',
    value: '. When residents choose buses, trains, or bicycles, neighborhoods become quieter and far more ',
  },
  {
    kind: 'blank',
    blank: { id: 'c3', prefix: 'sustain', suffix: 'able', fullWord: 'sustainable' },
  },
  { kind: 'text', value: ' for future ' },
  {
    kind: 'blank',
    blank: { id: 'c4', prefix: 'gener', suffix: 'ations', fullWord: 'generations' },
  },
  { kind: 'text', value: '. However, achieving a ' },
  {
    kind: 'blank',
    blank: { id: 'c5', prefix: 'substan', suffix: 'tial', fullWord: 'substantial' },
  },
  { kind: 'text', value: ' shift in commuter habits requires clear planning and strong ' },
  {
    kind: 'blank',
    blank: { id: 'c6', prefix: 'commu', suffix: 'nity', fullWord: 'community' },
  },
  { kind: 'text', value: ' investment.' },
];

export const DIAGNOSTIC_CTEST_BLANKS: DiagnosticCBlank[] = DIAGNOSTIC_CTEST_SEGMENTS.filter(
  (s): s is { kind: 'blank'; blank: DiagnosticCBlank } => s.kind === 'blank'
).map((s) => s.blank);

/** 12 tiles: 7 real English words + 5 plausible pseudo-words */
export const DIAGNOSTIC_WORDS: Array<{ word: string; isReal: boolean; note: string }> = [
  { word: 'collaborate', isReal: true, note: 'Real verb: work jointly with others.' },
  { word: 'enviromental', isReal: false, note: 'Fake: missing the "n" in "environmental".' },
  { word: 'abundant', isReal: true, note: 'Real adjective: available in large quantities.' },
  { word: 'consistant', isReal: false, note: 'Fake: correct spelling is "consistent".' },
  { word: 'plausible', isReal: true, note: 'Real adjective: seeming reasonable.' },
  { word: 'independant', isReal: false, note: 'Fake: correct ending is "-ent".' },
  { word: 'resilient', isReal: true, note: 'Real adjective: quick to recover.' },
  { word: 'perspectiv', isReal: false, note: 'Fake: missing final "e" in "perspective".' },
  { word: 'facilitate', isReal: true, note: 'Real verb: make a process easier.' },
  { word: 'accomodate', isReal: false, note: 'Fake: correct spelling has double "m" ("accommodate").' },
  { word: 'tranquil', isReal: true, note: 'Real adjective: calm and peaceful.' },
  { word: 'inevitable', isReal: true, note: 'Real adjective: certain to happen.' },
];

export const DIAGNOSTIC_READING_PASSAGE_BEFORE =
  'Although remote work expanded rapidly over the past decade, many universities and research teams still value shared physical libraries. Scholars notice that informal conversations between colleagues often spark unexpected solutions to complex problems. While digital archives make journals universally accessible from home, dedicated quiet spaces remain ';

export const DIAGNOSTIC_READING_PASSAGE_AFTER =
  ' for deep concentration, collaborative writing, and sustained intellectual focus throughout demanding academic semesters.';

export const DIAGNOSTIC_READING_PASSAGE_FULL = `${DIAGNOSTIC_READING_PASSAGE_BEFORE}indispensable${DIAGNOSTIC_READING_PASSAGE_AFTER}`;

export interface DiagnosticReadingQuestion {
  id: string;
  type: 'fill_blank' | 'main_idea';
  promptLabel: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const DIAGNOSTIC_READING_QUESTIONS: DiagnosticReadingQuestion[] = [
  {
    id: 'rq1',
    type: 'fill_blank',
    promptLabel: 'Fill in the blank',
    question: 'Choose the best word to complete the highlighted blank in the passage.',
    options: ['indispensable', 'temporary', 'avoidable', 'unrelated'],
    correctIndex: 0,
    explanation:
      'The contrast clause ("While digital archives make journals universally accessible...") requires a strong positive word like "indispensable" (essential).',
  },
  {
    id: 'rq2',
    type: 'main_idea',
    promptLabel: 'Main idea',
    question: 'Which statement best captures the main idea of the passage?',
    options: [
      'Digital archives are no longer accessible from home.',
      'Even with digital access, shared physical libraries still provide vital focus and collaboration.',
      'Universities require students to print every academic journal.',
      'Remote work has stopped researchers from collaborating altogether.',
    ],
    correctIndex: 1,
    explanation:
      'The passage balances the convenience of digital archives with the continuing value of quiet, shared library spaces.',
  },
];

export const DIAGNOSTIC_WRITING_SECONDS = 180; // 3 minutes

export const DIAGNOSTIC_WRITING_PROMPT =
  'Describe a daily habit that helps you learn or stay focused, and explain why it works well for you. Aim for 50–80 clear, connected words.';
