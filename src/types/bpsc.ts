export type ViewTab = 'syllabus' | 'notes' | 'mcq' | 'test' | 'revision';

export interface ChapterMeta {
  id: string;
  subjectId: string;
  order: number;
  title: string;
  subtitle: string;
  ncertRef: string;
  examWeight: 'उच्च' | 'मध्यम' | 'अति उच्च';
  estimatedMinutes: number;
  keyTopics: string[];
}

export interface SubjectMeta {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  prelimsWeight: string;
  mainsRelevance: string;
  description: string;
  chapters: ChapterMeta[];
}

export interface NoteTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface NoteSection {
  heading: string;
  explanation: string;
  keyPoints: string[];
  example?: string;
}

export interface ComparisonItem {
  title: string;
  leftLabel: string;
  rightLabel: string;
  rows: Array<{
    basis: string;
    left: string;
    right: string;
  }>;
}

export interface DefinitionItem {
  term: string;
  meaning: string;
}

export interface TimelineEntry {
  period: string;
  event: string;
  significance: string;
}

export interface RealPyqItem {
  year: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  verifiedNote?: string;
}

export interface ChapterNotesData {
  chapterId: string;
  title: string;
  subjectTitle: string;
  ncertSource: string;
  overview: string;
  learningGoals: string[];
  sections: NoteSection[];
  tables: NoteTable[];
  comparisons: ComparisonItem[];
  definitions: DefinitionItem[];
  timeline: TimelineEntry[];
  importantPlacesAndPeople: Array<{
    name: string;
    category: 'स्थान' | 'व्यक्ति' | 'घटना' | 'ग्रंथ / स्रोत';
    detail: string;
  }>;
  vviFacts: string[];
  realPyqs: RealPyqItem[];
  examStrategyTip: string;
  sourceNote?: string;
}

export interface McqQuestion {
  id: string;
  chapterId: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  wrongReasons: [string, string, string, string];
  subtopic: string;
  difficulty: 'आसान' | 'मध्यम' | 'कठिन';
  pyqYear?: string;
}

export interface RevisionPackData {
  chapterId: string;
  shortNotes: string[];
  oneLiners: Array<{
    question: string;
    answer: string;
  }>;
  importantDates: Array<{
    date: string;
    event: string;
  }>;
  quickMnemonics: Array<{
    topic: string;
    trick: string;
  }>;
}

export interface WrongAnswerEntry {
  id: string;
  questionId: string;
  chapterId: string;
  chapterTitle: string;
  subjectTitle: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  selectedIndex: number;
  explanation: string;
  wrongReason: string;
  subtopic: string;
  sourceMode: 'mcq' | 'test';
  addedAt: string;
  mastered: boolean;
}

export interface TestAttemptRecord {
  id: string;
  chapterId: string;
  chapterTitle: string;
  subjectTitle: string;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  weakSubtopics: string[];
}

export interface RevisionScheduleItem {
  chapterId: string;
  chapterTitle: string;
  subjectTitle: string;
  completedAt: string;
  dueDate: string;
  completedRevision: boolean;
}

export interface TeacherMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface UserStudyState {
  activeChapterId: string;
  unlockedChapterIds: string[];
  completedChapterIds: string[];
  notesCache: Record<string, ChapterNotesData>;
  mcqsCache: Record<string, McqQuestion[]>;
  revisionCache: Record<string, RevisionPackData>;
  mcqProgress: Record<string, {
    answers: Record<string, number>;
    currentIndex: number;
  }>;
  wrongAnswers: WrongAnswerEntry[];
  testAttempts: TestAttemptRecord[];
  revisionSchedule: RevisionScheduleItem[];
  teacherHistory: TeacherMessage[];
  weakTopicExplanations: Record<string, string>;
}
