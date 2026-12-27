import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, X, Menu } from 'lucide-react';
import type {
  ChapterMeta,
  McqQuestion,
  SubjectMeta,
  TeacherMessage,
  TestAttemptRecord,
  UserStudyState,
  ViewTab,
  WrongAnswerEntry,
} from './types/bpsc';
import { findChapterMeta, getNextChapterMeta, ALL_CHAPTERS } from './data/syllabus';
import { loadStudyState, saveStudyState, createInitialState } from './utils/storage';
import {
  askPersonalTeacher,
  explainWeakTopic,
  generateChapterMcqs,
  generateChapterNotes,
  generateRevisionPack,
} from './services/api';
import { SyllabusView } from './components/SyllabusView';
import { NotesView } from './components/NotesView';
import { McqPracticeView } from './components/McqPracticeView';
import { ChapterTestView } from './components/ChapterTestView';
import { RevisionView } from './components/RevisionView';
import { TeacherDrawer } from './components/TeacherDrawer';

const NAV_ITEMS: Array<{ id: ViewTab; label: string }> = [
  { id: 'syllabus', label: 'सिलेबस' },
  { id: 'notes', label: 'अध्याय नोट्स' },
  { id: 'mcq', label: 'अभ्यास MCQ' },
  { id: 'test', label: 'मॉक टेस्ट' },
  { id: 'revision', label: 'रिवीज़न' },
];

export default function App() {
  const [state, setState] = useState<UserStudyState>(() => loadStudyState());
  const [activeTab, setActiveTab] = useState<ViewTab>('syllabus');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(false);

  // Per-action loading and error states
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [mcqLoading, setMcqLoading] = useState(false);
  const [mcqError, setMcqError] = useState<string | null>(null);
  const [revisionLoading, setRevisionLoading] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [explainingTopic, setExplainingTopic] = useState<string | null>(null);
  const [teacherSending, setTeacherSending] = useState(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    saveStudyState(state);
  }, [state]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const activeInfo = findChapterMeta(state.activeChapterId) || findChapterMeta(ALL_CHAPTERS[0].id)!;
  const activeChapter = activeInfo.chapter;
  const activeSubject = activeInfo.subject;
  const nextChapter = getNextChapterMeta(activeChapter.id);

  const activeNotes = state.notesCache[activeChapter.id] || null;
  const activeMcqs = state.mcqsCache[activeChapter.id] || null;
  const activeRevision = state.revisionCache[activeChapter.id] || null;
  const activeMcqProg = state.mcqProgress[activeChapter.id] || { answers: {}, currentIndex: 0 };

  const fetchNotes = useCallback(async (chapter: ChapterMeta, subject: SubjectMeta) => {
    setNotesLoading(true);
    setNotesError(null);
    try {
      const generated = await generateChapterNotes(chapter, subject.title);
      setState((prev) => ({
        ...prev,
        notesCache: { ...prev.notesCache, [chapter.id]: generated },
      }));
    } catch (err) {
      setNotesError(err instanceof Error ? err.message : 'नोट्स तैयार करने में त्रुटि हुई।');
    } finally {
      setNotesLoading(false);
    }
  }, []);

  const fetchMcqs = useCallback(async (chapter: ChapterMeta, subject: SubjectMeta) => {
    setMcqLoading(true);
    setMcqError(null);
    try {
      const generated = await generateChapterMcqs(chapter, subject.title);
      setState((prev) => ({
        ...prev,
        mcqsCache: { ...prev.mcqsCache, [chapter.id]: generated },
      }));
    } catch (err) {
      setMcqError(err instanceof Error ? err.message : 'MCQ तैयार करने में त्रुटि हुई।');
    } finally {
      setMcqLoading(false);
    }
  }, []);

  const fetchRevision = useCallback(async (chapter: ChapterMeta, subject: SubjectMeta) => {
    setRevisionLoading(true);
    setRevisionError(null);
    try {
      const generated = await generateRevisionPack(chapter, subject.title);
      setState((prev) => ({
        ...prev,
        revisionCache: { ...prev.revisionCache, [chapter.id]: generated },
      }));
    } catch (err) {
      setRevisionError(err instanceof Error ? err.message : 'रिवीज़न पैक तैयार करने में त्रुटि हुई।');
    } finally {
      setRevisionLoading(false);
    }
  }, []);

  const handleStartChapter = (
    chapter: ChapterMeta,
    subject: SubjectMeta,
    mode: 'notes' | 'mcq' | 'test' = 'notes'
  ) => {
    setNotesError(null);
    setMcqError(null);
    setRevisionError(null);
    setState((prev) => ({
      ...prev,
      activeChapterId: chapter.id,
      unlockedChapterIds: prev.unlockedChapterIds.includes(chapter.id)
        ? prev.unlockedChapterIds
        : [...prev.unlockedChapterIds, chapter.id],
    }));
    setActiveTab(mode);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (mode === 'notes' && !state.notesCache[chapter.id]) {
      void fetchNotes(chapter, subject);
    }
    if ((mode === 'mcq' || mode === 'test') && !state.mcqsCache[chapter.id]) {
      void fetchMcqs(chapter, subject);
    }
  };

  const handleSelectNav = (tab: ViewTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMcqAnswer = (question: McqQuestion, optionIndex: number) => {
    setState((prev) => {
      const prog = prev.mcqProgress[question.chapterId] || { answers: {}, currentIndex: 0 };
      if (prog.answers[question.id] !== undefined) return prev;

      const updatedAnswers = { ...prog.answers, [question.id]: optionIndex };
      let updatedWrongs = prev.wrongAnswers;

      if (optionIndex !== question.correctIndex) {
        const exists = prev.wrongAnswers.some((w) => w.questionId === question.id && !w.mastered);
        if (!exists) {
          const entry: WrongAnswerEntry = {
            id: `wrong-${question.id}-${Date.now()}`,
            questionId: question.id,
            chapterId: question.chapterId,
            chapterTitle: activeChapter.title,
            subjectTitle: activeSubject.title,
            question: question.question,
            options: question.options,
            correctIndex: question.correctIndex,
            selectedIndex: optionIndex,
            explanation: question.explanation,
            wrongReason: question.wrongReasons[optionIndex] || '',
            subtopic: question.subtopic,
            sourceMode: 'mcq',
            addedAt: new Date().toISOString(),
            mastered: false,
          };
          updatedWrongs = [entry, ...prev.wrongAnswers];
        }
      }

      return {
        ...prev,
        mcqProgress: {
          ...prev.mcqProgress,
          [question.chapterId]: {
            ...prog,
            answers: updatedAnswers,
          },
        },
        wrongAnswers: updatedWrongs,
      };
    });
  };

  const handleMcqIndexChange = (idx: number) => {
    setState((prev) => {
      const prog = prev.mcqProgress[activeChapter.id] || { answers: {}, currentIndex: 0 };
      return {
        ...prev,
        mcqProgress: {
          ...prev.mcqProgress,
          [activeChapter.id]: { ...prog, currentIndex: idx },
        },
      };
    });
  };

  const handleResetMcq = () => {
    setState((prev) => ({
      ...prev,
      mcqProgress: {
        ...prev.mcqProgress,
        [activeChapter.id]: { answers: {}, currentIndex: 0 },
      },
    }));
  };

  const handleFinishTest = (params: {
    attempt: TestAttemptRecord;
    wrongItems: Array<{ question: McqQuestion; selectedIndex: number }>;
  }) => {
    setState((prev) => {
      const newWrongs: WrongAnswerEntry[] = [];
      for (const item of params.wrongItems) {
        const alreadyExists = prev.wrongAnswers.some(
          (w) => w.questionId === item.question.id && !w.mastered
        );
        if (!alreadyExists) {
          newWrongs.push({
            id: `wrong-${item.question.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            questionId: item.question.id,
            chapterId: item.question.chapterId,
            chapterTitle: activeChapter.title,
            subjectTitle: activeSubject.title,
            question: item.question.question,
            options: item.question.options,
            correctIndex: item.question.correctIndex,
            selectedIndex: item.selectedIndex,
            explanation: item.question.explanation,
            wrongReason: item.question.wrongReasons[item.selectedIndex] || '',
            subtopic: item.question.subtopic,
            sourceMode: 'test',
            addedAt: new Date().toISOString(),
            mastered: false,
          });
        }
      }

      return {
        ...prev,
        testAttempts: [params.attempt, ...prev.testAttempts],
        wrongAnswers: [...newWrongs, ...prev.wrongAnswers],
      };
    });
  };

  const handleScheduleRevision = () => {
    const due = new Date();
    due.setDate(due.getDate() + 7);
    setState((prev) => {
      const filtered = prev.revisionSchedule.filter((r) => r.chapterId !== activeChapter.id);
      return {
        ...prev,
        revisionSchedule: [
          {
            chapterId: activeChapter.id,
            chapterTitle: activeChapter.title,
            subjectTitle: activeSubject.title,
            completedAt: new Date().toISOString(),
            dueDate: due.toISOString(),
            completedRevision: false,
          },
          ...filtered,
        ],
      };
    });
    setNotice(`"${activeChapter.title}" के लिए 7 दिन बाद का रिवीज़न टेस्ट तय कर दिया गया।`);
  };

  const handleMarkScheduleDone = (chapterId: string) => {
    setState((prev) => ({
      ...prev,
      revisionSchedule: prev.revisionSchedule.map((r) =>
        r.chapterId === chapterId ? { ...r, completedRevision: true } : r
      ),
    }));
    setNotice('रिवीज़न टेस्ट पूर्ण चिह्नित किया गया।');
  };

  const handleToggleWrongMastered = (id: string) => {
    setState((prev) => ({
      ...prev,
      wrongAnswers: prev.wrongAnswers.map((w) =>
        w.id === id ? { ...w, mastered: !w.mastered } : w
      ),
    }));
  };

  const handleExplainTopic = async (params: {
    topic: string;
    chapterTitle: string;
    wrongQuestion?: string;
    openDrawer?: boolean;
  }) => {
    if (params.openDrawer) {
      setTeacherOpen(true);
      setTeacherSending(true);
      setTeacherError(null);
      const userMsg: TeacherMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: `कृपया "${params.topic}" टॉपिक को बिल्कुल आसान हिंदी में उदाहरण सहित दोबारा समझाएँ।`,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        teacherHistory: [...prev.teacherHistory, userMsg],
      }));
      try {
        const explanation = await explainWeakTopic(params);
        const botMsg: TeacherMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: explanation,
          timestamp: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          weakTopicExplanations: { ...prev.weakTopicExplanations, [params.topic]: explanation },
          teacherHistory: [...prev.teacherHistory, botMsg],
        }));
      } catch (err) {
        setTeacherError(err instanceof Error ? err.message : 'व्याख्या लोड नहीं हो सकी।');
      } finally {
        setTeacherSending(false);
      }
      return;
    }

    setExplainingTopic(params.topic);
    try {
      const explanation = await explainWeakTopic(params);
      setState((prev) => ({
        ...prev,
        weakTopicExplanations: { ...prev.weakTopicExplanations, [params.topic]: explanation },
      }));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'व्याख्या तैयार करने में समस्या आई।');
    } finally {
      setExplainingTopic(null);
    }
  };

  const handleSendTeacherMessage = async (text: string) => {
    const userMsg: TeacherMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...state.teacherHistory, userMsg];
    setState((prev) => ({ ...prev, teacherHistory: nextHistory }));
    setTeacherSending(true);
    setTeacherError(null);
    try {
      const reply = await askPersonalTeacher({
        message: text,
        activeChapter: `${activeSubject.title} — ${activeChapter.title}`,
        history: state.teacherHistory,
      });
      const assistantMsg: TeacherMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        teacherHistory: [...prev.teacherHistory, assistantMsg],
      }));
    } catch (err) {
      setTeacherError(err instanceof Error ? err.message : 'शिक्षक से उत्तर नहीं मिल सका।');
    } finally {
      setTeacherSending(false);
    }
  };

  const handleClearChat = () => {
    const initial = createInitialState().teacherHistory;
    setState((prev) => ({ ...prev, teacherHistory: initial }));
    setTeacherError(null);
  };

  const handleMarkCompleted = () => {
    setState((prev) => ({
      ...prev,
      completedChapterIds: prev.completedChapterIds.includes(activeChapter.id)
        ? prev.completedChapterIds
        : [...prev.completedChapterIds, activeChapter.id],
    }));
    setNotice(`"${activeChapter.title}" पूर्ण चिह्नित किया गया। आप जब चाहें अगले अध्याय पर चल सकते हैं।`);
  };

  const handleApproveNextChapter = () => {
    if (!nextChapter) return;
    setState((prev) => ({
      ...prev,
      completedChapterIds: prev.completedChapterIds.includes(activeChapter.id)
        ? prev.completedChapterIds
        : [...prev.completedChapterIds, activeChapter.id],
    }));
    handleStartChapter(nextChapter.chapter, nextChapter.subject, 'notes');
    setNotice(`आपकी अनुमति से नया अध्याय शुरू: "${nextChapter.chapter.title}"`);
  };

  const isCurrentCompleted = state.completedChapterIds.includes(activeChapter.id);
  const isCurrentScheduled = state.revisionSchedule.some(
    (r) => r.chapterId === activeChapter.id && !r.completedRevision
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark text element */}
          <button
            type="button"
            onClick={() => handleSelectNav('syllabus')}
            className="font-display text-2xl font-normal tracking-tight text-navy whitespace-nowrap shrink-0 cursor-pointer"
          >
            नालंदा BPSC
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-navy border-navy font-semibold'
                      : 'border-transparent hover:text-ink hover:border-line-strong'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTeacherOpen(true)}
              className="px-4 py-2 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-navy-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              शिक्षक से पूछें
            </button>
            <button
              type="button"
              aria-label="मेनू खोलें"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-ink hover:bg-surface-muted cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-line bg-surface px-4 py-2 flex flex-col">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`py-2.5 text-left text-sm border-b border-line last:border-b-0 cursor-pointer ${
                  activeTab === item.id ? 'text-navy font-semibold' : 'text-ink-secondary'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Non-intrusive inline toast notification */}
      {notice && (
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="bg-teal-soft border border-teal/25 rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-sm text-ink">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal shrink-0" />
              <span>{notice}</span>
            </span>
            <button
              type="button"
              aria-label="बंद करें"
              onClick={() => setNotice(null)}
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'syllabus' && (
          <SyllabusView
            state={state}
            onStartChapter={handleStartChapter}
            onContinueActive={() => handleSelectNav('notes')}
          />
        )}

        {activeTab === 'notes' && (
          <NotesView
            chapter={activeChapter}
            subject={activeSubject}
            notes={activeNotes}
            isLoading={notesLoading}
            error={notesError}
            isCompleted={isCurrentCompleted}
            nextChapter={nextChapter}
            onGenerateNotes={() => void fetchNotes(activeChapter, activeSubject)}
            onGoToMcq={() => {
              handleSelectNav('mcq');
              if (!activeMcqs) void fetchMcqs(activeChapter, activeSubject);
            }}
            onGoToTest={() => {
              handleSelectNav('test');
              if (!activeMcqs) void fetchMcqs(activeChapter, activeSubject);
            }}
            onGoToRevision={() => handleSelectNav('revision')}
            onApproveNextChapter={handleApproveNextChapter}
            onMarkCompleted={handleMarkCompleted}
          />
        )}

        {activeTab === 'mcq' && (
          <McqPracticeView
            chapter={activeChapter}
            subject={activeSubject}
            questions={activeMcqs}
            answers={activeMcqProg.answers}
            currentIndex={activeMcqProg.currentIndex}
            isLoading={mcqLoading}
            error={mcqError}
            onGenerateMcqs={() => void fetchMcqs(activeChapter, activeSubject)}
            onSelectAnswer={handleMcqAnswer}
            onChangeIndex={handleMcqIndexChange}
            onResetPractice={handleResetMcq}
            onGoToTest={() => handleSelectNav('test')}
            onGoToRevision={() => handleSelectNav('revision')}
          />
        )}

        {activeTab === 'test' && (
          <ChapterTestView
            chapter={activeChapter}
            subject={activeSubject}
            questions={activeMcqs}
            isLoading={mcqLoading}
            error={mcqError}
            onGenerateMcqs={() => void fetchMcqs(activeChapter, activeSubject)}
            onFinishTest={handleFinishTest}
            onGoToRevision={() => handleSelectNav('revision')}
            onExplainWeakTopic={(topic) =>
              void handleExplainTopic({
                topic,
                chapterTitle: activeChapter.title,
                openDrawer: true,
              })
            }
            onScheduleRevision={handleScheduleRevision}
            isScheduled={isCurrentScheduled}
          />
        )}

        {activeTab === 'revision' && (
          <RevisionView
            chapter={activeChapter}
            subject={activeSubject}
            revisionPack={activeRevision}
            wrongAnswers={state.wrongAnswers}
            revisionSchedule={state.revisionSchedule}
            testAttempts={state.testAttempts}
            weakTopicExplanations={state.weakTopicExplanations}
            isLoadingPack={revisionLoading}
            packError={revisionError}
            explainingTopic={explainingTopic}
            onGeneratePack={() => void fetchRevision(activeChapter, activeSubject)}
            onToggleWrongMastered={handleToggleWrongMastered}
            onExplainTopic={(p) => void handleExplainTopic(p)}
            onScheduleRevision={handleScheduleRevision}
            onMarkScheduleDone={handleMarkScheduleDone}
            onStartRevisionTest={(chapterId) => {
              const info = findChapterMeta(chapterId);
              if (info) handleStartChapter(info.chapter, info.subject, 'test');
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-line bg-surface mt-12">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-ink-muted">
          <p>नालंदा BPSC — हिंदी माध्यम BPSC CCE अध्ययन एवं अभ्यास मंच</p>
          <p>NCERT पाठ्यक्रम एवं आधिकारिक प्रारंभिक परीक्षा प्रणाली (+1 / -1/3) पर आधारित</p>
        </div>
      </footer>

      {/* Slide-over Personal Teacher Drawer */}
      <TeacherDrawer
        open={teacherOpen}
        onClose={() => setTeacherOpen(false)}
        activeChapterLabel={`${activeSubject.title} · ${activeChapter.title}`}
        messages={state.teacherHistory}
        isSending={teacherSending}
        error={teacherError}
        onSendMessage={(text) => void handleSendTeacherMessage(text)}
        onClearChat={handleClearChat}
      />
    </div>
  );
}
