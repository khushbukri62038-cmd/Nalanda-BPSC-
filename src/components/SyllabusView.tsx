import { useState } from 'react';
import { ChevronDown, ChevronRight, Lock, CheckCircle2, BookOpen, ArrowRight } from 'lucide-react';
import { BPSC_EXAM_PATTERN, BPSC_SUBJECTS, ALL_CHAPTERS } from '../data/syllabus';
import type { ChapterMeta, SubjectMeta, UserStudyState } from '../types/bpsc';

interface SyllabusViewProps {
  state: UserStudyState;
  onStartChapter: (chapter: ChapterMeta, subject: SubjectMeta, mode?: 'notes' | 'mcq' | 'test') => void;
  onContinueActive: () => void;
}

const HERO_IMG = '/src/assets/images/hero_nalanda_study_1798345363502.jpg';

export function SyllabusView({ state, onStartChapter, onContinueActive }: SyllabusViewProps) {
  const [openSubjectId, setOpenSubjectId] = useState<string>('ancient-history');
  const [patternTab, setPatternTab] = useState<'prelims' | 'mains'>('prelims');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const activeChapter = ALL_CHAPTERS.find((c) => c.id === state.activeChapterId) || ALL_CHAPTERS[0];
  const pendingRevisions = state.wrongAnswers.filter((w) => !w.mastered).length;
  const dueSevenDay = state.revisionSchedule.filter((r) => !r.completedRevision).length;
  const avgScore =
    state.testAttempts.length > 0
      ? (
          state.testAttempts.reduce((sum, a) => sum + a.score, 0) / state.testAttempts.length
        ).toFixed(2)
      : '—';

  return (
    <div className="space-y-12">
      {/* Hero Split — Balanced 2-column with Nalanda heritage image */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-surface border border-line rounded-xl p-8 lg:p-10 flex flex-col justify-between">
          <div className="space-y-5">
            <p className="text-sm text-ink-muted">
              BPSC संयुक्त प्रतियोगी परीक्षा (CCE) · हिंदी माध्यम · शुरुआत से
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.2] font-normal text-ink">
              संपूर्ण BPSC सिलेबस और अध्यायवार व्यक्तिगत अध्ययन
            </h1>
            <p className="text-base leading-relaxed text-ink-secondary max-w-2xl">
              NCERT और आधिकारिक BPSC पैटर्न के अनुसार सभी 11 विषय — एक समय में एक अध्याय। बिना आपकी अनुमति हम अगले अध्याय पर नहीं बढ़ते। हर अध्याय के साथ विस्तृत नोट्स, वास्तविक वर्ष वाले PYQ, 30 MCQ अभ्यास, 30 मिनट मॉक टेस्ट और 7-दिन रिवीज़न योजना।
            </p>
          </div>

          <div className="pt-8 mt-8 border-t border-line flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onContinueActive}
              className="inline-flex items-center gap-2 px-6 py-3 bg-navy hover:bg-navy-hover text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <span>अध्याय {activeChapter.order}: पढ़ाई शुरू करें</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('full-syllabus-list');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 py-3 bg-surface-muted hover:bg-line text-ink text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>पूरा सिलेबस देखें (11 विषय)</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-line bg-navy min-h-[280px] lg:min-h-full">
          {!heroImgFailed ? (
            <img
              src={HERO_IMG}
              alt="प्राचीन नालंदा विश्वविद्यालय के ऐतिहासिक अवशेष — बिहार"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 bg-gradient-to-br from-navy to-ink text-white">
              <div className="text-center space-y-2">
                <BookOpen className="w-10 h-10 mx-auto opacity-80" />
                <p className="font-display text-2xl">नालंदा BPSC</p>
                <p className="text-sm opacity-80">बिहार लोक सेवा आयोग तैयारी मंच</p>
              </div>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-xs opacity-90">ऐतिहासिक धरोहर · बिहार</p>
            <p className="font-display text-xl leading-snug mt-1">
              प्राचीन नालंदा विश्वविद्यालय
            </p>
            <p className="text-xs opacity-85 mt-1">
              ज्ञान और अनुशासन की वही परंपरा — आज की BPSC रणनीति के साथ
            </p>
          </div>
        </div>
      </section>

      {/* 4-column Progress Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-xs text-ink-muted">पूर्ण अध्याय</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
            {state.completedChapterIds.length} / {ALL_CHAPTERS.length}
          </p>
          <p className="text-xs text-ink-secondary mt-1">
            अनलॉक: {state.unlockedChapterIds.length} अध्याय
          </p>
        </div>
        <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-xs text-ink-muted">रिवीज़न सूची (गलत प्रश्न)</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
            {pendingRevisions}
          </p>
          <p className="text-xs text-ink-secondary mt-1">
            {pendingRevisions === 0 ? 'अभी कोई लंबित नहीं' : 'दोहराने के लिए शेष'}
          </p>
        </div>
        <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-xs text-ink-muted">औसत टेस्ट स्कोर</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
            {avgScore === '—' ? '—' : `${avgScore} / 30`}
          </p>
          <p className="text-xs text-ink-secondary mt-1">
            {state.testAttempts.length} मॉक टेस्ट पूर्ण
          </p>
        </div>
        <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-xs text-ink-muted">7-दिन रिवीज़न रिमाइंडर</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
            {dueSevenDay}
          </p>
          <p className="text-xs text-ink-secondary mt-1">
            {dueSevenDay === 0 ? 'अध्याय पूर्ण होने पर जुड़ेंगे' : 'आगामी रिवीज़न टेस्ट'}
          </p>
        </div>
      </section>

      {/* Official BPSC Exam Pattern */}
      <section className="bg-surface border border-line rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-line">
          <div>
            <h2 className="text-2xl font-normal text-ink">आधिकारिक BPSC CCE परीक्षा पैटर्न</h2>
            <p className="text-sm text-ink-secondary mt-1">
              वर्तमान लागू परीक्षा-पद्धति (प्रारंभिक परीक्षा में 4 विकल्प एवं -1/3 ऋणात्मक अंकन)
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg self-start">
            <button
              type="button"
              onClick={() => setPatternTab('prelims')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                patternTab === 'prelims'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              प्रारंभिक परीक्षा
            </button>
            <button
              type="button"
              onClick={() => setPatternTab('mains')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                patternTab === 'mains'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              मुख्य परीक्षा व साक्षात्कार
            </button>
          </div>
        </div>

        <div className="overflow-x-auto mt-6">
          {patternTab === 'prelims' ? (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-3 pr-4 font-medium">घटक</th>
                  <th className="py-3 px-4 font-medium">प्रश्न / नियम</th>
                  <th className="py-3 px-4 font-medium">अंक</th>
                  <th className="py-3 px-4 font-medium">समय</th>
                  <th className="py-3 pl-4 font-medium">विवरण</th>
                </tr>
              </thead>
              <tbody>
                {BPSC_EXAM_PATTERN.prelims.rows.map((row) => (
                  <tr key={row.stage} className="border-b border-line last:border-b-0">
                    <td className="py-3.5 pr-4 font-medium text-ink">{row.stage}</td>
                    <td className="py-3.5 px-4 text-ink-secondary tabular-nums">{row.questions}</td>
                    <td className="py-3.5 px-4 text-ink-secondary tabular-nums">{row.marks}</td>
                    <td className="py-3.5 px-4 text-ink-secondary tabular-nums">{row.duration}</td>
                    <td className="py-3.5 pl-4 text-ink-secondary">{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-3 pr-4 font-medium">प्रश्नपत्र</th>
                  <th className="py-3 px-4 font-medium">पूर्णांक</th>
                  <th className="py-3 px-4 font-medium">समय</th>
                  <th className="py-3 pl-4 font-medium">प्रकृति एवं विषय क्षेत्र</th>
                </tr>
              </thead>
              <tbody>
                {BPSC_EXAM_PATTERN.mains.rows.map((row) => (
                  <tr key={row.stage} className="border-b border-line last:border-b-0">
                    <td className="py-3.5 pr-4 font-medium text-ink">{row.stage}</td>
                    <td className="py-3.5 px-4 text-ink-secondary tabular-nums">{row.marks}</td>
                    <td className="py-3.5 px-4 text-ink-secondary tabular-nums">{row.duration}</td>
                    <td className="py-3.5 pl-4 text-ink-secondary">{row.nature}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Complete 11-Subject Chapter-Wise Syllabus */}
      <section id="full-syllabus-list" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h2 className="text-2xl sm:text-3xl font-normal text-ink">संपूर्ण 11-विषय पाठ्यक्रम</h2>
            <p className="text-sm text-ink-secondary mt-1">
              क्रमबद्ध तैयारी के लिए एक समय में एक अध्याय पढ़ें। किसी विशेष अध्याय पर जाने के लिए आप उसे सीधे खोल भी सकते हैं।
            </p>
          </div>
          <p className="text-sm text-ink-muted tabular-nums">
            कुल 11 विषय · {ALL_CHAPTERS.length} अध्याय
          </p>
        </div>

        <div className="space-y-3">
          {BPSC_SUBJECTS.map((subject) => {
            const isOpen = openSubjectId === subject.id;
            const doneCount = subject.chapters.filter((c) => state.completedChapterIds.includes(c.id)).length;

            return (
              <div key={subject.id} className="bg-surface border border-line rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSubjectId(isOpen ? '' : subject.id)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-surface-muted/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span className="tabular-nums">विषय {subject.order}</span>
                      <span aria-hidden="true">·</span>
                      <span>प्रारंभिक भार: {subject.prelimsWeight}</span>
                      <span aria-hidden="true">·</span>
                      <span>{subject.mainsRelevance}</span>
                    </div>
                    <h3 className="text-xl font-normal text-ink mt-1">{subject.title}</h3>
                    <p className="text-sm text-ink-secondary mt-1">{subject.description}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden sm:inline text-xs text-ink-muted tabular-nums whitespace-nowrap">
                      {doneCount} / {subject.chapters.length} पूर्ण
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-5 h-5 text-ink-secondary" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-ink-secondary" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-line divide-y divide-line">
                    {subject.chapters.map((chapter) => {
                      const isCompleted = state.completedChapterIds.includes(chapter.id);
                      const isUnlocked = state.unlockedChapterIds.includes(chapter.id);
                      const isActive = state.activeChapterId === chapter.id;
                      const isReadyOffline = Boolean(state.notesCache[chapter.id]);

                      return (
                        <div
                          key={chapter.id}
                          className={`px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${
                            isActive ? 'bg-teal-soft/45' : ''
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                              <span className="tabular-nums">अध्याय {chapter.order}</span>
                              <span aria-hidden="true">·</span>
                              <span>महत्व: {chapter.examWeight}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">लगभग {chapter.estimatedMinutes} मिनट</span>
                              {isCompleted && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-teal font-medium inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> पूर्ण
                                  </span>
                                </>
                              )}
                              {!isCompleted && isActive && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-navy font-medium">वर्तमान अध्याय</span>
                                </>
                              )}
                              {!isUnlocked && !isActive && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-ink-muted inline-flex items-center gap-1">
                                    <Lock className="w-3 h-3" /> अनुमति प्रतीक्षित
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-base font-semibold text-ink">{chapter.title}</p>
                            <p className="text-sm text-ink-secondary">{chapter.subtitle}</p>
                            <p className="text-xs text-ink-muted">संदर्भ: {chapter.ncertRef}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onStartChapter(chapter, subject, 'notes')}
                              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isActive || isReadyOffline
                                  ? 'bg-navy text-white hover:bg-navy-hover'
                                  : 'bg-surface-muted text-ink hover:bg-line'
                              }`}
                            >
                              {isActive
                                ? 'नोट्स पढ़ें'
                                : isReadyOffline
                                  ? 'अध्याय खोलें'
                                  : 'अनलॉक कर नोट्स बनाएँ'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
