import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  BookOpen,
  RotateCw,
  ClipboardList,
  Clock,
} from 'lucide-react';
import type { ChapterMeta, ChapterNotesData, SubjectMeta } from '../types/bpsc';

interface NotesViewProps {
  chapter: ChapterMeta;
  subject: SubjectMeta;
  notes: ChapterNotesData | null;
  isLoading: boolean;
  error: string | null;
  isCompleted: boolean;
  nextChapter: { chapter: ChapterMeta; subject: SubjectMeta } | null;
  onGenerateNotes: () => void;
  onGoToMcq: () => void;
  onGoToTest: () => void;
  onGoToRevision: () => void;
  onApproveNextChapter: () => void;
  onMarkCompleted: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const ANCIENT_IMG = '/src/assets/images/study_ancient_bihar_1798345365174.jpg';

export function NotesView({
  chapter,
  subject,
  notes,
  isLoading,
  error,
  isCompleted,
  nextChapter,
  onGenerateNotes,
  onGoToMcq,
  onGoToTest,
  onGoToRevision,
  onApproveNextChapter,
  onMarkCompleted,
}: NotesViewProps) {
  const [pyqAnswers, setPyqAnswers] = useState<Record<number, number>>({});
  const [imgFailed, setImgFailed] = useState(false);
  const [showPermissionConfirm, setShowPermissionConfirm] = useState(false);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto bg-surface border border-line rounded-xl p-12 text-center space-y-4">
        <Loader2 className="w-8 h-8 text-navy animate-spin mx-auto" />
        <h2 className="text-2xl font-normal text-ink">
          अध्याय के विस्तृत नोट्स तैयार हो रहे हैं...
        </h2>
        <p className="text-sm text-ink-secondary">
          {subject.title} · अध्याय {chapter.order}: {chapter.title} — NCERT एवं BPSC सिलेबस के अनुसार आसान हिंदी में नोट्स लिखे जा रहे हैं।
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto bg-crimson-soft border border-crimson/25 rounded-xl p-8 space-y-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-crimson">नोट्स तैयार करने में समस्या</h2>
            <p className="text-sm text-ink">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGenerateNotes}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy text-white text-sm font-medium rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>पुनः प्रयास करें</span>
        </button>
      </div>
    );
  }

  if (!notes) {
    return (
      <div className="max-w-3xl mx-auto bg-surface border border-line rounded-xl p-10 text-center space-y-5">
        <BookOpen className="w-9 h-9 text-navy mx-auto" />
        <div className="space-y-2">
          <p className="text-xs text-ink-muted">
            {subject.title} · अध्याय {chapter.order}
          </p>
          <h2 className="text-2xl sm:text-3xl font-normal text-ink">{chapter.title}</h2>
          <p className="text-sm text-ink-secondary max-w-xl mx-auto">
            {chapter.subtitle}। संदर्भ: {chapter.ncertRef}।
          </p>
        </div>
        <button
          type="button"
          onClick={onGenerateNotes}
          className="inline-flex items-center gap-2 px-6 py-3 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
        >
          <span>इस अध्याय के विस्तृत हिंदी नोट्स तैयार करें</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Main Editorial Notes Column */}
      <article className="lg:col-span-8 space-y-10 min-w-0">
        {/* Chapter Header */}
        <header className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span>{notes.subjectTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">अध्याय {chapter.order}</span>
            <span aria-hidden="true">·</span>
            <span>परीक्षा महत्व: {chapter.examWeight}</span>
            {isCompleted && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-teal font-medium">अध्याय पूर्ण</span>
              </>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-normal leading-tight text-ink">
            {notes.title}
          </h1>

          <p className="text-sm text-ink-muted">
            स्रोत एवं संदर्भ: {notes.ncertSource}
          </p>

          <p className="text-base leading-[1.75] text-ink-secondary">
            {notes.overview}
          </p>

          {chapter.id === 'ah-1' && !imgFailed && (
            <div className="rounded-lg overflow-hidden border border-line aspect-[16/9] max-h-[300px]">
              <img
                src={ANCIENT_IMG}
                alt="प्राचीन पाषाण औज़ार एवं मृदभांड अवशेष"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {notes.learningGoals.length > 0 && (
            <div className="pt-5 border-t border-line space-y-2.5">
              <p className="text-sm font-semibold text-ink">इस अध्याय में आप सीखेंगे:</p>
              <ul className="space-y-1.5 text-sm text-ink-secondary list-disc pl-5">
                {notes.learningGoals.map((goal) => (
                  <li key={goal} className="leading-relaxed">
                    {goal}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </header>

        {/* Detailed Sections */}
        <section id="notes-sections" className="space-y-6">
          {notes.sections.map((sec, idx) => (
            <div
              key={`${sec.heading}-${idx}`}
              className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4"
            >
              <h2 className="text-2xl font-normal text-ink">{sec.heading}</h2>
              <p className="text-base leading-[1.75] text-ink-secondary">{sec.explanation}</p>

              <ul className="space-y-2 text-[15px] leading-relaxed text-ink list-disc pl-5 pt-1">
                {sec.keyPoints.map((pt, pIdx) => (
                  <li key={pIdx}>{pt}</li>
                ))}
              </ul>

              {sec.example && (
                <div className="bg-surface-muted rounded-lg p-4 text-sm leading-relaxed text-ink-secondary">
                  <span className="font-semibold text-ink">आसान उदाहरण: </span>
                  {sec.example}
                </div>
              )}
            </div>
          ))}
        </section>

        {/* Tables */}
        {notes.tables.length > 0 && (
          <section id="notes-tables" className="space-y-6">
            {notes.tables.map((table, tIdx) => (
              <div key={tIdx} className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-normal text-ink">{table.title}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-line-strong text-ink">
                        {table.headers.map((h, hIdx) => (
                          <th key={hIdx} className="py-3 pr-4 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-line last:border-b-0">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-3 pr-4 align-top leading-relaxed ${
                                cIdx === 0 ? 'font-medium text-ink' : 'text-ink-secondary'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Important Comparisons */}
        {notes.comparisons.length > 0 && (
          <section id="notes-comparisons" className="space-y-6">
            {notes.comparisons.map((comp, idx) => (
              <div key={idx} className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-normal text-ink">{comp.title}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-line-strong text-ink">
                        <th className="py-3 pr-4 font-semibold">आधार</th>
                        <th className="py-3 px-4 font-semibold">{comp.leftLabel}</th>
                        <th className="py-3 pl-4 font-semibold">{comp.rightLabel}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comp.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-line last:border-b-0">
                          <td className="py-3 pr-4 font-medium text-ink">{row.basis}</td>
                          <td className="py-3 px-4 text-ink-secondary">{row.left}</td>
                          <td className="py-3 pl-4 text-ink-secondary">{row.right}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Definitions */}
        {notes.definitions.length > 0 && (
          <section id="notes-definitions" className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-2xl font-normal text-ink">महत्वपूर्ण परिभाषाएँ</h2>
            <dl className="divide-y divide-line">
              {notes.definitions.map((d, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <dt className="sm:col-span-4 text-sm font-semibold text-ink">{d.term}</dt>
                  <dd className="sm:col-span-8 text-sm leading-relaxed text-ink-secondary">{d.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Timeline */}
        {notes.timeline.length > 0 && (
          <section id="notes-timeline" className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-2xl font-normal text-ink">महत्वपूर्ण तारीखें एवं घटनाक्रम</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line-strong text-ink">
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">कालखंड / वर्ष</th>
                    <th className="py-2.5 px-4 font-semibold">घटना</th>
                    <th className="py-2.5 pl-4 font-semibold">महत्व</th>
                  </tr>
                </thead>
                <tbody>
                  {notes.timeline.map((item, idx) => (
                    <tr key={idx} className="border-b border-line last:border-b-0">
                      <td className="py-3 pr-4 font-mono text-xs sm:text-sm text-navy tabular-nums whitespace-nowrap">
                        {item.period}
                      </td>
                      <td className="py-3 px-4 font-medium text-ink">{item.event}</td>
                      <td className="py-3 pl-4 text-ink-secondary">{item.significance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Important Places & People */}
        {notes.importantPlacesAndPeople.length > 0 && (
          <section id="notes-places" className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-2xl font-normal text-ink">महत्वपूर्ण व्यक्ति, स्थान एवं स्रोत</h2>
            <div className="divide-y divide-line">
              {notes.importantPlacesAndPeople.map((item, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <p className="text-sm font-semibold text-ink">
                    {item.name}
                    <span className="font-normal text-ink-muted"> · {item.category}</span>
                  </p>
                  <p className="text-sm leading-relaxed text-ink-secondary">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VVI Facts for BPSC */}
        {notes.vviFacts.length > 0 && (
          <section id="notes-vvi" className="bg-amber-soft border border-amber/25 rounded-xl p-6 sm:p-8 space-y-4">
            <div>
              <p className="text-xs font-semibold text-amber">BPSC परीक्षा विशेष</p>
              <h2 className="text-2xl font-normal text-ink mt-1">
                अत्यंत महत्वपूर्ण (VVI) तथ्य
              </h2>
            </div>
            <ol className="space-y-2.5 text-[15px] leading-relaxed text-ink list-decimal pl-5">
              {notes.vviFacts.map((fact, idx) => (
                <li key={idx}>{fact}</li>
              ))}
            </ol>
          </section>
        )}

        {/* Verified Real-Year PYQs */}
        <section id="notes-pyq" className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs text-ink-muted">केवल सत्यापित आधिकारिक वर्ष सहित</p>
            <h2 className="text-2xl font-normal text-ink mt-1">
              पिछले वर्षों के वास्तविक प्रश्न (PYQ)
            </h2>
          </div>

          {notes.realPyqs.length === 0 ? (
            <p className="text-sm text-ink-secondary bg-surface-muted rounded-lg p-4">
              इस अध्याय के लिए कोई ऐसा PYQ दर्ज नहीं किया गया जिसका वास्तविक BPSC वर्ष शत-प्रतिशत सत्यापित हो। हम कोई काल्पनिक PYQ नहीं जोड़ते।
            </p>
          ) : (
            <div className="space-y-6">
              {notes.realPyqs.map((pyq, pIdx) => {
                const chosen = pyqAnswers[pIdx];
                const isAnswered = chosen !== undefined;
                const isRight = chosen === pyq.correctIndex;

                return (
                  <div key={pIdx} className="space-y-3 pb-6 border-b border-line last:border-b-0 last:pb-0">
                    <p className="text-xs font-medium text-navy">
                      {pyq.year}
                      {pyq.verifiedNote ? ` · ${pyq.verifiedNote}` : ''}
                    </p>
                    <p className="text-base font-semibold text-ink leading-relaxed">{pyq.question}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {pyq.options.map((opt, oIdx) => {
                        let cls = 'border-line bg-surface hover:bg-surface-muted text-ink';
                        if (isAnswered) {
                          if (oIdx === pyq.correctIndex) {
                            cls = 'border-teal bg-teal-soft text-ink font-medium';
                          } else if (oIdx === chosen) {
                            cls = 'border-crimson bg-crimson-soft text-ink';
                          } else {
                            cls = 'border-line bg-surface-muted/50 text-ink-muted';
                          }
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => setPyqAnswers((prev) => ({ ...prev, [pIdx]: oIdx }))}
                            className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer disabled:cursor-default flex items-start gap-2.5 ${cls}`}
                          >
                            <span className="font-mono text-xs mt-0.5 shrink-0">{OPTION_LABELS[oIdx]}.</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div className={`rounded-lg p-4 text-sm space-y-1 ${isRight ? 'bg-teal-soft' : 'bg-crimson-soft'}`}>
                        <p className={`font-semibold inline-flex items-center gap-1.5 ${isRight ? 'text-teal' : 'text-crimson'}`}>
                          {isRight ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          <span>{isRight ? 'सही उत्तर!' : `गलत उत्तर। सही विकल्प: ${OPTION_LABELS[pyq.correctIndex]}`}</span>
                        </p>
                        <p className="text-ink-secondary leading-relaxed">{pyq.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Exam Strategy & Explicit Permission Gate */}
        <section className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-teal">शिक्षक की परीक्षा रणनीति</p>
            <p className="text-[15px] leading-relaxed text-ink-secondary">{notes.examStrategyTip}</p>
          </div>

          <div className="pt-5 border-t border-line flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onGoToMcq}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" />
              <span>30 MCQ अभ्यास शुरू करें</span>
            </button>
            <button
              type="button"
              onClick={onGoToTest}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-muted text-ink text-sm font-medium rounded-lg hover:bg-line transition-colors cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              <span>30 मिनट का टेस्ट दें</span>
            </button>
            <button
              type="button"
              onClick={onGoToRevision}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-muted text-ink text-sm font-medium rounded-lg hover:bg-line transition-colors cursor-pointer"
            >
              <span>शॉर्ट नोट्स व 20 One-Liner</span>
            </button>
          </div>

          <div className="pt-5 border-t border-line space-y-3">
            <p className="text-sm text-ink-secondary">
              नियम: आपकी अनुमति के बिना हम अगले अध्याय पर नहीं जाएँगे। जब आप इस अध्याय को पूरी तरह समझ लें, तभी आगे बढ़ें।
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {!isCompleted && (
                <button
                  type="button"
                  onClick={onMarkCompleted}
                  className="px-4 py-2 text-sm font-medium border border-teal text-teal rounded-lg hover:bg-teal-soft transition-colors cursor-pointer"
                >
                  इस अध्याय को पूर्ण चिह्नित करें
                </button>
              )}
              {nextChapter && !showPermissionConfirm && (
                <button
                  type="button"
                  onClick={() => setShowPermissionConfirm(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-navy border border-navy/30 rounded-lg hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  <span>अगले अध्याय पर चलने की अनुमति दें</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {nextChapter && showPermissionConfirm && (
              <div className="bg-surface-muted border border-line-strong rounded-lg p-4 space-y-3">
                <p className="text-sm text-ink">
                  क्या आप वाकई <strong>{chapter.title}</strong> को यहीं रोककर/पूरा कर अगले अध्याय{' '}
                  <strong>
                    "{nextChapter.chapter.title}" ({nextChapter.subject.title})
                  </strong>{' '}
                  पर चलना चाहते हैं?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPermissionConfirm(false);
                      onApproveNextChapter();
                    }}
                    className="px-4 py-2 bg-navy text-white text-sm font-medium rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
                  >
                    हाँ, अगले अध्याय पर चलें
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPermissionConfirm(false)}
                    className="px-4 py-2 bg-surface border border-line text-ink text-sm font-medium rounded-lg hover:bg-line/50 transition-colors cursor-pointer"
                  >
                    नहीं, यही अध्याय दोहराएँ
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {notes.sourceNote && (
          <p className="text-xs text-ink-muted px-1">{notes.sourceNote}</p>
        )}
      </article>

      {/* Sticky Study Companion Rail */}
      <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
        <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
          <p className="text-sm font-semibold text-ink">अध्याय अनुक्रमणिका</p>
          <nav className="flex flex-col space-y-2 text-sm text-ink-secondary">
            <a href="#notes-sections" className="hover:text-navy transition-colors">विस्तृत टॉपिक नोट्स</a>
            {notes.tables.length > 0 && (
              <a href="#notes-tables" className="hover:text-navy transition-colors">तुलनात्मक टेबल</a>
            )}
            {notes.comparisons.length > 0 && (
              <a href="#notes-comparisons" className="hover:text-navy transition-colors">महत्वपूर्ण अंतर</a>
            )}
            {notes.definitions.length > 0 && (
              <a href="#notes-definitions" className="hover:text-navy transition-colors">महत्वपूर्ण परिभाषाएँ</a>
            )}
            {notes.timeline.length > 0 && (
              <a href="#notes-timeline" className="hover:text-navy transition-colors">तारीखें एवं घटनाक्रम</a>
            )}
            {notes.importantPlacesAndPeople.length > 0 && (
              <a href="#notes-places" className="hover:text-navy transition-colors">प्रमुख व्यक्ति व स्थान</a>
            )}
            <a href="#notes-vvi" className="hover:text-amber transition-colors font-medium">BPSC VVI तथ्य</a>
            <a href="#notes-pyq" className="hover:text-navy transition-colors">वास्तविक वर्ष PYQ</a>
          </nav>
        </div>

        <div className="bg-surface border border-line rounded-xl p-6 space-y-3">
          <p className="text-sm font-semibold text-ink">अध्याय पूर्णता क्रम</p>
          <ol className="space-y-2 text-xs text-ink-secondary list-decimal pl-4">
            <li>आराम से पूरा नोट्स पढ़ें और VVI तथ्य दोहराएँ</li>
            <li>30 MCQ अभ्यास करें (एक बार में 1 प्रश्न)</li>
            <li>30 मिनट का टाइमर टेस्ट दें (-1/3 अंक नियम)</li>
            <li>रिवीज़न में शॉर्ट नोट्स व 20 One-Liner पढ़ें</li>
            <li>7 दिन बाद रिवीज़न टेस्ट से पक्का करें</li>
          </ol>
        </div>
      </aside>
    </div>
  );
}
