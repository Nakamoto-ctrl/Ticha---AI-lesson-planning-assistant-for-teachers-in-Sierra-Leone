// Shared types for EduBridge Lesson Planner

export type ClassLevel =
  | 'Primary 1'
  | 'Primary 2'
  | 'Primary 3'
  | 'Primary 4'
  | 'Primary 5'
  | 'Primary 6'
  | 'JSS 1'
  | 'JSS 2'
  | 'JSS 3';

export type Subject =
  | 'English'
  | 'Mathematics'
  | 'Integrated Science'
  | 'Social Studies';

export type LessonLength = '30 min' | '40 min' | '60 min';

export type ClassSize = 'Under 30' | '30–50' | 'Over 50';

export type MaterialsOption =
  | 'Chalk and board only'
  | 'Some charts and objects'
  | 'Textbooks';

export type EditAction =
  | 'Simpler language'
  | 'Shorter'
  | 'More practice questions'
  | 'Multi-grade version'
  | 'Explain in Krio (beta)';

export type FeedbackTick =
  | 'Matches curriculum'
  | 'Easy to use'
  | 'Saved me time'
  | 'Contains an error';

export type ConversationStep =
  | 'classLevel'
  | 'subject'
  | 'topic'
  | 'lessonLength'
  | 'classSize'
  | 'materials'
  | 'isMultiGrade'
  | 'generating'
  | 'complete';

export interface LessonInput {
  classLevel?: ClassLevel;
  subject?: Subject;
  topic?: string;
  lessonLength?: LessonLength;
  classSize?: ClassSize;
  materials?: MaterialsOption;
  isMultiGrade?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'assistant' | 'teacher';
  text: string;
  timestamp: string;
  isPlan?: boolean;
  planLogId?: string;
  planMeta?: LessonInput;
  editLabel?: string;
  isError?: boolean;
}

export interface EvaluationLogEntry {
  id: string;
  timestamp: string;
  classLevel: string;
  subject: string;
  rating: number | null;
  ticks: FeedbackTick[];
  comment: string;
  usedEditButtons: boolean;
  editButtonsPressed: EditAction[];
}

export const CLASS_OPTIONS: ClassLevel[] = [
  'Primary 1',
  'Primary 2',
  'Primary 3',
  'Primary 4',
  'Primary 5',
  'Primary 6',
  'JSS 1',
  'JSS 2',
  'JSS 3',
];

export const SUBJECT_OPTIONS: Subject[] = [
  'English',
  'Mathematics',
  'Integrated Science',
  'Social Studies',
];

export const LENGTH_OPTIONS: LessonLength[] = ['30 min', '40 min', '60 min'];

export const CLASS_SIZE_OPTIONS: ClassSize[] = ['Under 30', '30–50', 'Over 50'];

export const MATERIALS_OPTIONS: MaterialsOption[] = [
  'Chalk and board only',
  'Some charts and objects',
  'Textbooks',
];

export const EDIT_ACTIONS: EditAction[] = [
  'Simpler language',
  'Shorter',
  'More practice questions',
  'Multi-grade version',
  'Explain in Krio (beta)',
];

export const FEEDBACK_TICKS: FeedbackTick[] = [
  'Matches curriculum',
  'Easy to use',
  'Saved me time',
  'Contains an error',
];
