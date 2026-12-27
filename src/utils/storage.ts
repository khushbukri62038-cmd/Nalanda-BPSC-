import type { UserStudyState } from '../types/bpsc';
import { CHAPTER_1_NOTES } from '../data/chapter1Notes';
import { CHAPTER_1_MCQS } from '../data/chapter1Mcqs';
import { CHAPTER_1_REVISION } from '../data/chapter1Revision';

const STORAGE_KEY = 'nalanda_bpsc_study_state_v1';

export function createInitialState(): UserStudyState {
  return {
    activeChapterId: 'ah-1',
    unlockedChapterIds: ['ah-1'],
    completedChapterIds: [],
    notesCache: {
      'ah-1': CHAPTER_1_NOTES,
    },
    mcqsCache: {
      'ah-1': CHAPTER_1_MCQS,
    },
    revisionCache: {
      'ah-1': CHAPTER_1_REVISION,
    },
    mcqProgress: {},
    wrongAnswers: [],
    testAttempts: [],
    revisionSchedule: [],
    teacherHistory: [
      {
        id: 'welcome-msg',
        role: 'assistant',
        text: 'नमस्ते! मैं नालंदा BPSC में आपका व्यक्तिगत शिक्षक हूँ। हम बिल्कुल शुरुआत से हिंदी माध्यम में पूरी BPSC CCE परीक्षा की तैयारी करेंगे। आपकी अनुमति के बिना हम अगले अध्याय पर नहीं जाएँगे। अभी हमारा पहला अध्याय "पाषाण काल एवं प्रागैतिहासिक काल" तैयार है — कोई भी शंका हो या कोई विशेष विषय समझना हो तो निस्संकोच पूछें।',
        timestamp: new Date().toISOString(),
      },
    ],
    weakTopicExplanations: {},
  };
}

export function loadStudyState(): UserStudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<UserStudyState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      notesCache: {
        'ah-1': CHAPTER_1_NOTES,
        ...(parsed.notesCache || {}),
      },
      mcqsCache: {
        'ah-1': CHAPTER_1_MCQS,
        ...(parsed.mcqsCache || {}),
      },
      revisionCache: {
        'ah-1': CHAPTER_1_REVISION,
        ...(parsed.revisionCache || {}),
      },
      unlockedChapterIds:
        Array.isArray(parsed.unlockedChapterIds) && parsed.unlockedChapterIds.length > 0
          ? parsed.unlockedChapterIds
          : ['ah-1'],
      completedChapterIds: Array.isArray(parsed.completedChapterIds) ? parsed.completedChapterIds : [],
      wrongAnswers: Array.isArray(parsed.wrongAnswers) ? parsed.wrongAnswers : [],
      testAttempts: Array.isArray(parsed.testAttempts) ? parsed.testAttempts : [],
      revisionSchedule: Array.isArray(parsed.revisionSchedule) ? parsed.revisionSchedule : [],
      teacherHistory:
        Array.isArray(parsed.teacherHistory) && parsed.teacherHistory.length > 0
          ? parsed.teacherHistory
          : base.teacherHistory,
      weakTopicExplanations: parsed.weakTopicExplanations || {},
    };
  } catch {
    return createInitialState();
  }
}

export function saveStudyState(state: UserStudyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function formatHindiDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('hi-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
