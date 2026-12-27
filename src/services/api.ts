import type {
  ChapterMeta,
  ChapterNotesData,
  McqQuestion,
  RevisionPackData,
  TeacherMessage,
} from '../types/bpsc';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'अनुरोध पूरा नहीं हो सका। कृपया पुनः प्रयास करें।');
  }
  return data;
}

export async function generateChapterNotes(
  chapter: ChapterMeta,
  subjectTitle: string
): Promise<ChapterNotesData> {
  return postJson<ChapterNotesData>('/api/notes', {
    chapterId: chapter.id,
    chapterTitle: chapter.title,
    subjectTitle,
    ncertRef: chapter.ncertRef,
    keyTopics: chapter.keyTopics,
  });
}

export async function generateChapterMcqs(
  chapter: ChapterMeta,
  subjectTitle: string
): Promise<McqQuestion[]> {
  const data = await postJson<{ questions: McqQuestion[] }>('/api/mcqs', {
    chapterId: chapter.id,
    chapterTitle: chapter.title,
    subjectTitle,
    keyTopics: chapter.keyTopics,
  });
  return data.questions;
}

export async function generateRevisionPack(
  chapter: ChapterMeta,
  subjectTitle: string
): Promise<RevisionPackData> {
  return postJson<RevisionPackData>('/api/revision', {
    chapterId: chapter.id,
    chapterTitle: chapter.title,
    subjectTitle,
  });
}

export async function explainWeakTopic(params: {
  topic: string;
  chapterTitle: string;
  wrongQuestion?: string;
}): Promise<string> {
  const data = await postJson<{ explanation: string }>('/api/explain-weak', params);
  return data.explanation;
}

export async function askPersonalTeacher(params: {
  message: string;
  activeChapter: string;
  history: TeacherMessage[];
}): Promise<string> {
  const data = await postJson<{ reply: string }>('/api/teacher-chat', {
    message: params.message,
    activeChapter: params.activeChapter,
    history: params.history.slice(-8).map((m) => ({ role: m.role, text: m.text })),
  });
  return data.reply;
}
