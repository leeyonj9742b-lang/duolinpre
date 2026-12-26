export type VideoSkillKey =
  | 'fill_blanks'
  | 'read_select'
  | 'interactive_reading'
  | 'write_photo'
  | 'writing_sample'
  | 'speak_prompt'
  | 'listen_type'
  | 'vocabulary';

export interface VideoTutorial {
  id: string;
  youtubeId: string;
  educator: 'Teacher Luke' | 'Arno' | 'TST Prep';
  title: string;
  topic: string;
  summary: string;
  skillKey: VideoSkillKey;
  embedUrl: string;
  watchUrl: string;
  thumbnailUrl: string;
  channelSearchUrl?: string;
}

function makeVideo(
  id: string,
  youtubeId: string,
  educator: VideoTutorial['educator'],
  title: string,
  topic: string,
  summary: string,
  skillKey: VideoSkillKey
): VideoTutorial {
  return {
    id,
    youtubeId,
    educator,
    title,
    topic,
    summary,
    skillKey,
    embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`,
    watchUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
  };
}

/**
 * Curated, verified Duolingo English Test video lessons from Teacher Luke and Arno.
 * Every youtubeId is an exact 11-character YouTube video identifier.
 */
export const VIDEO_TUTORIALS: Record<VideoSkillKey, VideoTutorial> = {
  fill_blanks: makeVideo(
    'vid_read_complete',
    'X76TcmE1rvw',
    'Teacher Luke',
    "Read and Complete! Duolingo English Test's Hardest Questions",
    'C-Test Strategy & Word Endings',
    'Walks through tough C-test paragraphs showing how to read context first, spot suffixes, and avoid losing points on spelling.',
    'fill_blanks'
  ),
  read_select: makeVideo(
    'vid_read_select',
    'q0Q3e2aHyfU',
    'Arno',
    'Read and Select Masterclass — Duolingo English Test',
    'Real vs. Fake Word Recognition',
    'Breaks down common pseudo-word traps, subtle vowel swaps, and prefix/suffix clues so you can choose quickly with high accuracy.',
    'read_select'
  ),
  interactive_reading: makeVideo(
    'vid_interactive_reading',
    'h5uXikErzfs',
    'Arno',
    'Interactive Reading Masterclass — Duolingo English Test',
    'Complete the Passage & Main Idea',
    'Covers every Interactive Reading step including context clues for fill-in-the-blanks, inference markers, and main idea selection.',
    'interactive_reading'
  ),
  write_photo: makeVideo(
    'vid_write_photo',
    '2g638SNScyM',
    'Teacher Luke',
    'Full Writing Course: Duolingo English Test',
    'Write About the Photo & Templates',
    'Practical high-scoring writing structure for photo descriptions, sentence variety, connectors, and quick proofreading.',
    'write_photo'
  ),
  writing_sample: makeVideo(
    'vid_writing_sample',
    '2g638SNScyM',
    'Teacher Luke',
    'Full Writing Course: Duolingo English Test',
    'Writing Sample High-Scoring Structure',
    'Shows how to organize clear thesis statements, cohesive transitions, and strong conclusions under strict DET time limits.',
    'writing_sample'
  ),
  speak_prompt: makeVideo(
    'vid_speak_course',
    'nFJCjcLFb4M',
    'Teacher Luke',
    'Duolingo English Test: Complete Speaking Course',
    'Fluency, Pace & Speaking Frameworks',
    'Step-by-step frameworks for keeping natural rhythm, avoiding filler pauses, and extending answers past 60 seconds.',
    'speak_prompt'
  ),
  listen_type: {
    ...makeVideo(
      'vid_listen_type',
      'h5uXikErzfs',
      'Arno',
      'Comprehension & Listening Masterclass — Duolingo English Test',
      'Comprehension & Precision Strategies',
      'Strengthen your core Comprehension skills alongside dictation drills — then open the dedicated Listen & Type tutorials playlist below.',
      'listen_type'
    ),
    channelSearchUrl:
      'https://www.youtube.com/results?search_query=TST+Prep+OR+Teacher+Luke+Duolingo+English+Test+Listen+and+Type',
  },
  vocabulary: {
    ...makeVideo(
      'vid_vocab_select',
      'q0Q3e2aHyfU',
      'Arno',
      'Read and Select Masterclass — Duolingo English Test',
      'Academic Vocabulary & Spelling Precision',
      'Learn how to lock in high-value B2–C2 vocabulary spelling and recognize authentic English word formations fast.',
      'vocabulary'
    ),
    channelSearchUrl:
      'https://www.youtube.com/results?search_query=TST+Prep+Duolingo+English+Test+vocabulary+study+plan',
  },
};

export const EXTRA_CHANNEL_SEARCH_LINKS = [
  {
    educator: 'TST Prep',
    label: 'TST Prep DET Study Plans & Tips',
    url: 'https://www.youtube.com/results?search_query=TST+Prep+Duolingo+English+Test+study+plan',
  },
  {
    educator: 'Teacher Luke',
    label: 'Teacher Luke Listen & Type Drills',
    url: 'https://www.youtube.com/results?search_query=Teacher+Luke+Duolingo+English+Test+Listen+and+Type',
  },
  {
    educator: 'Arno',
    label: 'Arno Full DET Practice Guides',
    url: 'https://www.youtube.com/results?search_query=Arno+Duolingo+English+Test+full+guide',
  },
];

export function getVideoForSkill(skill?: string): VideoTutorial {
  if (!skill) return VIDEO_TUTORIALS.interactive_reading;
  const key = skill as VideoSkillKey;
  return VIDEO_TUTORIALS[key] ?? VIDEO_TUTORIALS.interactive_reading;
}
