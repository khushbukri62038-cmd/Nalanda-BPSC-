import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  RotateCw,
  Eye,
  EyeOff,
  Calendar,
  BookOpen,
} from 'lucide-react';
import type {
  ChapterMeta,
  RevisionPackData,
  RevisionScheduleItem,
  SubjectMeta,
  TestAttemptRecord,
  WrongAnswerEntry,
} from '../types/bpsc';
import { formatHindiDate } from '../utils/storage';

interface RevisionViewProps {
  chapter: ChapterMeta;
  subject: SubjectMeta;
  revisionPack: RevisionPackData | null;
  wrongAnswers: WrongAnswerEntry[];
  revisionSchedule: RevisionScheduleItem[];
  testAttempts: TestAttemptRecord[];
  weakTopicExplanations: Record<string, string>;
  isLoadingPack: boolean;
  packError: string | null;
  explainingTopic: string | null;
  onGeneratePack: () => void;
  onToggleWrongMastered: (id: string) => void;
  onExplainTopic: (params: { topic: string; chapterTitle: string; wrongQuestion?: string }) => void;
  onScheduleRevision: () => void;
  onMarkScheduleDone: (chapterId: string) => void;
  onStartRevisionTest: (chapterId: string) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function RevisionView({
  chapter,
  subject,
  revisionPack,
  wrongAnswers,
  revisionSchedule,
  testAttempts,
  weakTopicExplanations,
  isLoadingPack,
  packError,
  explainingTopic,
  onGeneratePack,
  onToggleWrongMastered,
  onExplainTopic,
  onScheduleRevision,
  onMarkScheduleDone,
  onStartRevisionTest,
}: RevisionViewProps) {
  const [subTab, setSubTab] = useState<'pack' | 'mistakes' | 'schedule'>('pack');
  const [revealAllOneLiners, setRevealAllOneLiners] = useState(false);
  const [revealedItems, setRevealedItems] = useState<Record<number, boolean>>({});
  const [showMastered, setShowMastered] = useState(false);

  const visibleWrongs = wrongAnswers.filter((w) => (showMastered ? true : !w.mastered));
  const pendingCount = wrongAnswers.filter((w) => !w.mastered).length;
  const isCurrentScheduled = revisionSchedule.some(
    (s) => s.chapterId === chapter.id && !s.completedRevision
  );

  return (
    <div className="space-y-8">
      {/* Header & Sub-Navigation */}
      <div className="bg-surface border border-line rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <p className="text-xs text-ink-muted">
            {subject.title} · अध्याय {chapter.order} · रिवीज़न केंद्र
          </p>
          <h1 className="text-3xl font-normal text-ink mt-1">
            शॉर्ट नोट्स, 20 VVI One-Liner और रिवीज़न सूची
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('pack')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'pack' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            शॉर्ट नोट्स व One-Liner
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mistakes')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'mistakes' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            गलत प्रश्न ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('schedule')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'schedule' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            7-दिन रिवीज़न एवं स्कोर
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Revision Pack */}
      {subTab === 'pack' && (
        <div className="space-y-6">
          {isLoadingPack && (
            <div className="bg-surface border border-line rounded-xl p-12 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-navy animate-spin mx-auto" />
              <p className="text-lg font-display text-ink">
                शॉर्ट नोट्स एवं 20 VVI One-Liner तैयार हो रहे हैं...
              </p>
            </div>
          )}

          {!isLoadingPack && packError && (
            <div className="bg-crimson-soft border border-crimson/25 rounded-xl p-6 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
                <p className="text-sm text-ink">{packError}</p>
              </div>
              <button
                type="button"
                onClick={onGeneratePack}
                className="inline-flex items-center gap-2 px-4 py-2 bg-navy text-white text-sm rounded-lg cursor-pointer"
              >
                <RotateCw className="w-4 h-4" /> पुनः प्रयास करें
              </button>
            </div>
          )}

          {!isLoadingPack && !packError && !revisionPack && (
            <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-4">
              <BookOpen className="w-8 h-8 text-navy mx-auto" />
              <h2 className="text-2xl font-normal text-ink">{chapter.title}</h2>
              <p className="text-sm text-ink-secondary max-w-lg mx-auto">
                इस अध्याय के त्वरित शॉर्ट नोट्स, 20 VVI One-Liner प्रश्न, महत्वपूर्ण तिथियाँ और याद रखने के सूत्र तैयार करें।
              </p>
              <button
                type="button"
                onClick={onGeneratePack}
                className="px-6 py-2.5 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover cursor-pointer"
              >
                रिवीज़न पैक तैयार करें
              </button>
            </div>
          )}

          {!isLoadingPack && revisionPack && (
            <>
              {/* Short Notes */}
              <section className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-normal text-ink">त्वरित Short Notes</h2>
                <ul className="space-y-2.5 text-[15px] leading-relaxed text-ink list-disc pl-5">
                  {revisionPack.shortNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </section>

              {/* 20 VVI One-Liners */}
              <section className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-normal text-ink">20 VVI One-Liner प्रश्न</h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      उत्तर देखने के लिए किसी भी प्रश्न पर क्लिक करें
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevealAllOneLiners((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-surface-muted text-ink rounded-lg hover:bg-line cursor-pointer"
                  >
                    {revealAllOneLiners ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{revealAllOneLiners ? 'सभी उत्तर छिपाएँ' : 'सभी उत्तर दिखाएँ'}</span>
                  </button>
                </div>

                <div className="divide-y divide-line">
                  {revisionPack.oneLiners.map((item, idx) => {
                    const isShown = revealAllOneLiners || Boolean(revealedItems[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setRevealedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full py-3.5 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-surface-muted/50 px-2 rounded-md transition-colors cursor-pointer"
                      >
                        <span className="text-sm text-ink leading-relaxed">
                          <span className="font-mono text-xs text-ink-muted mr-2 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {item.question}
                        </span>
                        <span
                          className={`text-sm font-semibold shrink-0 ${
                            isShown ? 'text-teal' : 'text-ink-muted'
                          }`}
                        >
                          {isShown ? item.answer : 'उत्तर देखें'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Important Dates & Mnemonics side-by-side */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 bg-surface border border-line rounded-xl p-6 space-y-4">
                  <h2 className="text-xl font-normal text-ink">महत्वपूर्ण तारीखों एवं कालखंडों की सूची</h2>
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-line text-ink-muted">
                        <th className="py-2 pr-4 font-medium">तिथि / अवधि</th>
                        <th className="py-2 font-medium">घटना</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revisionPack.importantDates.map((d, idx) => (
                        <tr key={idx} className="border-b border-line last:border-b-0">
                          <td className="py-2.5 pr-4 font-mono text-xs text-navy tabular-nums whitespace-nowrap">
                            {d.date}
                          </td>
                          <td className="py-2.5 text-ink-secondary">{d.event}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section className="lg:col-span-5 bg-amber-soft border border-amber/25 rounded-xl p-6 space-y-4">
                  <h2 className="text-xl font-normal text-ink">याद रखने के आसान सूत्र</h2>
                  <div className="space-y-4">
                    {revisionPack.quickMnemonics.map((m, idx) => (
                      <div key={idx} className="space-y-1 pb-3 border-b border-amber/20 last:border-b-0 last:pb-0">
                        <p className="text-xs font-semibold text-amber">{m.topic}</p>
                        <p className="text-sm text-ink leading-relaxed">{m.trick}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {/* Sub-tab 2: Wrong Answers Revision List */}
      {subTab === 'mistakes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-secondary">
              MCQ अभ्यास और अध्याय टेस्ट में गलत हुए सभी प्रश्न यहाँ अपने आप जुड़ जाते हैं।
            </p>
            <button
              type="button"
              onClick={() => setShowMastered((v) => !v)}
              className="text-xs font-medium text-navy underline underline-offset-4 cursor-pointer"
            >
              {showMastered ? 'केवल शेष प्रश्न दिखाएँ' : 'समझ लिए गए प्रश्न भी दिखाएँ'}
            </button>
          </div>

          {visibleWrongs.length === 0 ? (
            <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-teal mx-auto" />
              <h3 className="text-xl font-normal text-ink">अभी कोई गलत प्रश्न लंबित नहीं है</h3>
              <p className="text-sm text-ink-secondary">
                जब आप MCQ अभ्यास या 30 मिनट का अध्याय टेस्ट देंगे, तो कोई भी गलत प्रश्न स्वतः यहाँ सुरक्षित हो जाएगा।
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleWrongs.map((item) => {
                const expText = weakTopicExplanations[item.subtopic];
                const isExplaining = explainingTopic === item.subtopic;
                return (
                  <div
                    key={item.id}
                    className={`bg-surface border rounded-xl p-6 space-y-3 ${
                      item.mastered ? 'border-teal/30 opacity-85' : 'border-line'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span>
                        {item.subjectTitle} · {item.chapterTitle} · टॉपिक: {item.subtopic}
                      </span>
                      <span>
                        स्रोत: {item.sourceMode === 'test' ? 'अध्याय टेस्ट' : 'MCQ अभ्यास'}
                        {item.mastered ? ' · समझ लिया गया' : ''}
                      </span>
                    </div>

                    <p className="text-base font-semibold text-ink leading-relaxed">{item.question}</p>

                    <div className="text-sm space-y-1">
                      <p className="text-crimson">
                        आपका उत्तर: {OPTION_LABELS[item.selectedIndex]}. {item.options[item.selectedIndex]}
                      </p>
                      <p className="text-teal font-medium">
                        सही उत्तर: {OPTION_LABELS[item.correctIndex]}. {item.options[item.correctIndex]}
                      </p>
                    </div>

                    <p className="text-sm text-ink-secondary leading-relaxed bg-surface-muted rounded-lg p-3.5">
                      {item.explanation}
                    </p>

                    {expText && (
                      <div className="bg-teal-soft border border-teal/20 rounded-lg p-4 text-sm text-ink whitespace-pre-line leading-relaxed">
                        <p className="font-semibold text-teal mb-1">शिक्षक द्वारा दोबारा सरल व्याख्या ({item.subtopic}):</p>
                        {expText}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onToggleWrongMastered(item.id)}
                        className="px-3.5 py-1.5 text-xs font-medium bg-surface-muted hover:bg-line text-ink rounded-lg cursor-pointer"
                      >
                        {item.mastered ? 'फिर से रिवीज़न में रखें' : 'अब समझ आ गया'}
                      </button>
                      <button
                        type="button"
                        disabled={isExplaining}
                        onClick={() =>
                          onExplainTopic({
                            topic: item.subtopic,
                            chapterTitle: item.chapterTitle,
                            wrongQuestion: item.question,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-navy border border-navy/25 rounded-lg hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                      >
                        {isExplaining && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>यह टॉपिक दोबारा आसान भाषा में समझें</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 3: 7-Day Revision Schedule & Test History */}
      {subTab === 'schedule' && (
        <div className="space-y-6">
          <section className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-normal text-ink">7 दिन बाद रिवीज़न टेस्ट योजना</h2>
                <p className="text-sm text-ink-secondary mt-1">
                  याददाश्त को स्थायी बनाने के लिए हर अध्याय का 7 दिन बाद दोबारा टेस्ट लेना अनिवार्य है।
                </p>
              </div>
              <button
                type="button"
                onClick={onScheduleRevision}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-navy text-white rounded-lg hover:bg-navy-hover cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>
                  {isCurrentScheduled
                    ? 'वर्तमान अध्याय पहले से तय है'
                    : 'इस अध्याय का 7-दिन रिवीज़न जोड़ें'}
                </span>
              </button>
            </div>

            {revisionSchedule.length === 0 ? (
              <p className="text-sm text-ink-muted bg-surface-muted rounded-lg p-5">
                अभी कोई 7-दिन का रिवीज़न टेस्ट तय नहीं है। ऊपर दिए बटन पर क्लिक करें या अध्याय टेस्ट पूरा करें।
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2.5 pr-4 font-medium">अध्याय</th>
                      <th className="py-2.5 px-4 font-medium">रिवीज़न तिथि</th>
                      <th className="py-2.5 px-4 font-medium">स्थिति</th>
                      <th className="py-2.5 pl-4 font-medium text-right">कार्य</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revisionSchedule.map((item) => {
                      const isDue = new Date(item.dueDate).getTime() <= Date.now();
                      return (
                        <tr key={item.chapterId} className="border-b border-line last:border-b-0">
                          <td className="py-3 pr-4">
                            <p className="font-medium text-ink">{item.chapterTitle}</p>
                            <p className="text-xs text-ink-muted">{item.subjectTitle}</p>
                          </td>
                          <td className="py-3 px-4 tabular-nums text-ink-secondary">
                            {formatHindiDate(item.dueDate)}
                          </td>
                          <td className="py-3 px-4">
                            {item.completedRevision ? (
                              <span className="text-teal font-medium">पूर्ण</span>
                            ) : isDue ? (
                              <span className="text-amber font-medium">आज देय है</span>
                            ) : (
                              <span className="text-ink-muted">आगामी</span>
                            )}
                          </td>
                          <td className="py-3 pl-4 text-right space-x-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onStartRevisionTest(item.chapterId)}
                              className="text-xs font-semibold text-navy hover:underline cursor-pointer"
                            >
                              टेस्ट दें
                            </button>
                            {!item.completedRevision && (
                              <button
                                type="button"
                                onClick={() => onMarkScheduleDone(item.chapterId)}
                                className="text-xs text-teal hover:underline cursor-pointer"
                              >
                                पूर्ण चिह्नित करें
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-2xl font-normal text-ink">पिछले मॉक टेस्ट परिणाम</h2>
            {testAttempts.length === 0 ? (
              <p className="text-sm text-ink-muted bg-surface-muted rounded-lg p-5">
                अभी तक कोई अध्याय टेस्ट नहीं दिया गया है।
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2.5 pr-4 font-medium">अध्याय</th>
                      <th className="py-2.5 px-4 font-medium">तिथि</th>
                      <th className="py-2.5 px-4 font-medium">सही / गलत</th>
                      <th className="py-2.5 px-4 font-medium">शुद्धता</th>
                      <th className="py-2.5 pl-4 font-medium">स्कोर</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testAttempts.map((a) => (
                      <tr key={a.id} className="border-b border-line last:border-b-0">
                        <td className="py-3 pr-4 font-medium text-ink">{a.chapterTitle}</td>
                        <td className="py-3 px-4 text-ink-secondary">{formatHindiDate(a.completedAt)}</td>
                        <td className="py-3 px-4 tabular-nums text-ink-secondary">
                          {a.correctCount} सही / {a.wrongCount} गलत
                        </td>
                        <td className="py-3 px-4 tabular-nums text-ink-secondary">{a.accuracyPercent}%</td>
                        <td className="py-3 pl-4 font-semibold tabular-nums text-navy">
                          {a.score.toFixed(2)} / {a.maxScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
