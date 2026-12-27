import { useEffect, useState, useRef } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Flag,
} from 'lucide-react';
import type { ChapterMeta, McqQuestion, SubjectMeta, TestAttemptRecord } from '../types/bpsc';

interface ChapterTestViewProps {
  chapter: ChapterMeta;
  subject: SubjectMeta;
  questions: McqQuestion[] | null;
  isLoading: boolean;
  error: string | null;
  onGenerateMcqs: () => void;
  onFinishTest: (params: {
    attempt: TestAttemptRecord;
    wrongItems: Array<{ question: McqQuestion; selectedIndex: number }>;
  }) => void;
  onGoToRevision: () => void;
  onExplainWeakTopic: (topic: string) => void;
  onScheduleRevision: () => void;
  isScheduled: boolean;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const TOTAL_TEST_SECONDS = 30 * 60; // 30 minutes

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ChapterTestView({
  chapter,
  subject,
  questions,
  isLoading,
  error,
  onGenerateMcqs,
  onFinishTest,
  onGoToRevision,
  onExplainWeakTopic,
  onScheduleRevision,
  isScheduled,
}: ChapterTestViewProps) {
  const [phase, setPhase] = useState<'intro' | 'running' | 'submitted'>('intro');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_TEST_SECONDS);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [result, setResult] = useState<TestAttemptRecord | null>(null);
  const submittedRef = useRef(false);

  const finalizeTest = (currentAnswers: Record<string, number>, currentSecondsLeft: number) => {
    if (!questions || questions.length === 0 || submittedRef.current) return;
    submittedRef.current = true;

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    const weakTopicMap: Record<string, number> = {};
    const wrongItems: Array<{ question: McqQuestion; selectedIndex: number }> = [];

    for (const q of questions) {
      const sel = currentAnswers[q.id];
      if (sel === undefined) {
        unansweredCount++;
      } else if (sel === q.correctIndex) {
        correctCount++;
      } else {
        wrongCount++;
        wrongItems.push({ question: q, selectedIndex: sel });
        weakTopicMap[q.subtopic] = (weakTopicMap[q.subtopic] || 0) + 1;
      }
    }

    // Official BPSC negative marking: +1 correct, -1/3 wrong, 0 unanswered
    const rawScore = correctCount - wrongCount / 3;
    const score = Number(rawScore.toFixed(2));
    const attempted = correctCount + wrongCount;
    const accuracyPercent = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
    const weakSubtopics = Object.entries(weakTopicMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name]) => name);

    const attempt: TestAttemptRecord = {
      id: `test-${Date.now()}`,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      subjectTitle: subject.title,
      completedAt: new Date().toISOString(),
      totalQuestions: questions.length,
      correctCount,
      wrongCount,
      unansweredCount,
      score,
      maxScore: questions.length,
      accuracyPercent,
      timeTakenSeconds: TOTAL_TEST_SECONDS - currentSecondsLeft,
      weakSubtopics,
    };

    setResult(attempt);
    setShowSubmitConfirm(false);
    setPhase('submitted');
    onFinishTest({ attempt, wrongItems });
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finalizeTest(answers, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, answers]);

  const startTest = () => {
    submittedRef.current = false;
    setAnswers({});
    setMarkedReview({});
    setCurrentIdx(0);
    setSecondsLeft(TOTAL_TEST_SECONDS);
    setResult(null);
    setShowSubmitConfirm(false);
    setPhase('running');
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto bg-surface border border-line rounded-xl p-12 text-center space-y-4">
        <Loader2 className="w-8 h-8 text-navy animate-spin mx-auto" />
        <h2 className="text-2xl font-normal text-ink">टेस्ट के 30 प्रश्न तैयार हो रहे हैं...</h2>
        <p className="text-sm text-ink-secondary">{subject.title} · {chapter.title}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto bg-crimson-soft border border-crimson/25 rounded-xl p-8 space-y-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-crimson">टेस्ट लोड करने में समस्या</h2>
            <p className="text-sm text-ink">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGenerateMcqs}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy text-white text-sm font-medium rounded-lg hover:bg-navy-hover cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>पुनः प्रयास करें</span>
        </button>
      </div>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto bg-surface border border-line rounded-xl p-10 text-center space-y-5">
        <Clock className="w-9 h-9 text-navy mx-auto" />
        <h2 className="text-2xl sm:text-3xl font-normal text-ink">30 मिनट का अध्याय टेस्ट</h2>
        <p className="text-sm text-ink-secondary max-w-xl mx-auto">
          इस अध्याय के लिए पहले 30 प्रश्न तैयार करें, फिर आधिकारिक BPSC अंकन प्रणाली (+1 सही, -1/3 गलत) के साथ समयबद्ध टेस्ट दें।
        </p>
        <button
          type="button"
          onClick={onGenerateMcqs}
          className="px-6 py-3 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover cursor-pointer"
        >
          30 प्रश्न तैयार करें
        </button>
      </div>
    );
  }

  if (phase === 'intro') {
    return (
      <div className="max-w-3xl mx-auto bg-surface border border-line rounded-xl p-8 sm:p-10 space-y-6">
        <div className="space-y-2">
          <p className="text-xs text-ink-muted">
            {subject.title} · अध्याय {chapter.order} · समयबद्ध मूल्यांकन
          </p>
          <h1 className="text-3xl font-normal text-ink">{chapter.title} — अध्याय टेस्ट</h1>
        </div>

        <div className="overflow-x-auto border-y border-line py-4">
          <table className="w-full text-sm text-left">
            <tbody>
              <tr className="border-b border-line">
                <td className="py-2.5 text-ink-muted">कुल प्रश्न</td>
                <td className="py-2.5 font-semibold text-ink tabular-nums">{questions.length} प्रश्न (4 विकल्प: A, B, C, D)</td>
              </tr>
              <tr className="border-b border-line">
                <td className="py-2.5 text-ink-muted">समय सीमा</td>
                <td className="py-2.5 font-semibold text-ink tabular-nums">30 मिनट</td>
              </tr>
              <tr className="border-b border-line">
                <td className="py-2.5 text-ink-muted">सही उत्तर पर अंक</td>
                <td className="py-2.5 font-semibold text-teal tabular-nums">+1 अंक</td>
              </tr>
              <tr className="border-b border-line">
                <td className="py-2.5 text-ink-muted">गलत उत्तर पर कटौती</td>
                <td className="py-2.5 font-semibold text-crimson tabular-nums">-1/3 अंक (-0.33) — लागू आधिकारिक BPSC पद्धति</td>
              </tr>
              <tr>
                <td className="py-2.5 text-ink-muted">छोड़े गए प्रश्न</td>
                <td className="py-2.5 font-semibold text-ink tabular-nums">0 अंक (कोई कटौती नहीं)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-sm text-ink-secondary leading-relaxed">
          निर्देश: टेस्ट शुरू होते ही 30 मिनट का टाइमर प्रारंभ हो जाएगा। अनुमान (तुक्का) से बचें क्योंकि हर गलत उत्तर पर 0.33 अंक कटते हैं। अंत में सभी गलत प्रश्न अपने आप आपकी रिवीज़न सूची में जुड़ जाएँगे और 7-दिन का रिवीज़न टेस्ट शेड्यूल किया जा सकता है।
        </p>

        <button
          type="button"
          onClick={startTest}
          className="inline-flex items-center gap-2 px-6 py-3 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
        >
          <span>टेस्ट शुरू करें (30:00)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (phase === 'submitted' && result) {
    const negDeducted = (result.wrongCount / 3).toFixed(2);
    const performanceLabel =
      result.score >= 24
        ? 'उत्कृष्ट प्रदर्शन'
        : result.score >= 18
          ? 'अच्छा प्रदर्शन — और मज़बूत करें'
          : result.score >= 12
            ? 'संतोषजनक — रिवीज़न की आवश्यकता'
            : 'दोबारा नोट्स पढ़ें और अभ्यास करें';

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-surface border border-line rounded-xl p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs text-ink-muted">अध्याय टेस्ट रिपोर्ट कार्ड · आधिकारिक BPSC अंकन (-1/3)</p>
            <h1 className="text-3xl font-normal text-ink">{chapter.title}</h1>
            <p className="text-sm font-semibold text-teal">{performanceLabel}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-surface-muted rounded-lg p-4">
              <p className="text-xs text-ink-muted">कुल प्राप्त अंक</p>
              <p className="text-2xl font-semibold text-navy tabular-nums mt-1">
                {result.score.toFixed(2)} / {result.maxScore}
              </p>
            </div>
            <div className="bg-teal-soft rounded-lg p-4">
              <p className="text-xs text-teal">सही उत्तर (+1)</p>
              <p className="text-2xl font-semibold text-teal tabular-nums mt-1">{result.correctCount}</p>
            </div>
            <div className="bg-crimson-soft rounded-lg p-4">
              <p className="text-xs text-crimson">गलत उत्तर (-{negDeducted})</p>
              <p className="text-2xl font-semibold text-crimson tabular-nums mt-1">{result.wrongCount}</p>
            </div>
            <div className="bg-surface-muted rounded-lg p-4">
              <p className="text-xs text-ink-muted">शुद्धता / छोड़े गए</p>
              <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
                {result.accuracyPercent}% · {result.unansweredCount}
              </p>
            </div>
          </div>

          <p className="text-sm text-ink-secondary tabular-nums">
            लिया गया समय: {formatClock(result.timeTakenSeconds)} / 30:00 · सभी गलत प्रश्न आपकी रिवीज़न सूची में जोड़ दिए गए हैं।
          </p>

          {result.weakSubtopics.length > 0 && (
            <div className="pt-4 border-t border-line space-y-3">
              <p className="text-sm font-semibold text-ink">आपके कमजोर टॉपिक (दोबारा समझें):</p>
              <div className="flex flex-wrap gap-2">
                {result.weakSubtopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onExplainWeakTopic(topic)}
                    className="px-3.5 py-2 text-xs font-medium bg-amber-soft border border-amber/30 text-ink rounded-lg hover:bg-amber/15 transition-colors cursor-pointer"
                  >
                    {topic} — सरल व्याख्या देखें
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-line flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onScheduleRevision}
              className="px-5 py-2.5 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover cursor-pointer"
            >
              {isScheduled ? '7-दिन रिवीज़न टेस्ट तय है' : '7 दिन बाद रिवीज़न टेस्ट तय करें'}
            </button>
            <button
              type="button"
              onClick={onGoToRevision}
              className="px-5 py-2.5 bg-surface-muted text-ink text-sm font-medium rounded-lg hover:bg-line cursor-pointer"
            >
              रिवीज़न सूची व शॉर्ट नोट्स देखें
            </button>
            <button
              type="button"
              onClick={startTest}
              className="px-5 py-2.5 border border-line text-ink text-sm font-medium rounded-lg hover:bg-surface-muted cursor-pointer"
            >
              दोबारा टेस्ट दें
            </button>
          </div>
        </div>

        {/* Full Answer Key Review */}
        <div className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="text-2xl font-normal text-ink">विस्तृत उत्तर कुंजी</h2>
          <div className="divide-y divide-line">
            {questions.map((q, idx) => {
              const sel = answers[q.id];
              const isRight = sel === q.correctIndex;
              const isSkipped = sel === undefined;
              return (
                <div key={q.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-ink leading-relaxed">
                      <span className="tabular-nums mr-1">{idx + 1}.</span>
                      {q.question}
                    </p>
                    <span
                      className={`text-xs font-medium shrink-0 inline-flex items-center gap-1 ${
                        isSkipped ? 'text-ink-muted' : isRight ? 'text-teal' : 'text-crimson'
                      }`}
                    >
                      {isSkipped ? (
                        'छोड़ा (0)'
                      ) : isRight ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> सही (+1)
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> गलत (-0.33)
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    सही उत्तर: <strong>{OPTION_LABELS[q.correctIndex]}. {q.options[q.correctIndex]}</strong>
                    {!isSkipped && !isRight && (
                      <> · आपका उत्तर: {OPTION_LABELS[sel]}. {q.options[sel]}</>
                    )}
                  </p>
                  <p className="text-xs text-ink-secondary leading-relaxed">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Running Test View
  const q = questions[currentIdx];
  const selected = answers[q.id];
  const answeredCount = Object.keys(answers).length;
  const isLowTime = secondsLeft < 300;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-5 min-w-0">
        {/* Top Timer Bar */}
        <div className="bg-surface border border-line rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm">
            <span className="font-semibold text-ink tabular-nums">
              प्रश्न {currentIdx + 1} / {questions.length}
            </span>
            <span className="text-ink-muted"> · हल: {answeredCount}</span>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`inline-flex items-center gap-2 font-mono text-base font-semibold tabular-nums ${
                isLowTime ? 'text-crimson' : 'text-navy'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatClock(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="px-4 py-1.5 text-sm font-semibold bg-navy text-white rounded-lg hover:bg-navy-hover cursor-pointer whitespace-nowrap"
            >
              टेस्ट सबमिट करें
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3 text-xs text-ink-muted border-b border-line pb-3">
            <span>टॉपिक: {q.subtopic} · सही: +1 · गलत: -0.33</span>
            <button
              type="button"
              onClick={() =>
                setMarkedReview((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
              }
              className={`inline-flex items-center gap-1 cursor-pointer ${
                markedReview[q.id] ? 'text-amber font-semibold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{markedReview[q.id] ? 'समीक्षा के लिए चिह्नित' : 'समीक्षा चिह्नित करें'}</span>
            </button>
          </div>

          <h2 className="text-xl leading-relaxed font-normal text-ink">{q.question}</h2>

          <div className="space-y-3">
            {q.options.map((opt, oIdx) => {
              const isChosen = selected === oIdx;
              return (
                <button
                  key={oIdx}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                  className={`w-full text-left px-5 py-4 rounded-xl border text-[15px] transition-colors cursor-pointer flex items-start gap-3 ${
                    isChosen
                      ? 'border-navy bg-surface-muted text-ink font-medium'
                      : 'border-line bg-surface hover:bg-surface-muted/60 text-ink'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-semibold mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                      isChosen
                        ? 'bg-navy text-white border-navy'
                        : 'bg-canvas text-ink-secondary border-line'
                    }`}
                  >
                    {OPTION_LABELS[oIdx]}
                  </span>
                  <span className="leading-relaxed">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm bg-surface-muted text-ink rounded-lg hover:bg-line disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> पिछला
              </button>
              {selected !== undefined && (
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[q.id];
                      return next;
                    })
                  }
                  className="px-3 py-2 text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  उत्तर हटाएँ
                </button>
              )}
            </div>

            {currentIdx + 1 < questions.length ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold bg-navy text-white rounded-lg hover:bg-navy-hover cursor-pointer"
              >
                अगला <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="px-5 py-2 text-sm font-semibold bg-teal text-white rounded-lg hover:opacity-90 cursor-pointer"
              >
                टेस्ट समाप्त करें
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right Question Palette */}
      <aside className="lg:col-span-4 bg-surface border border-line rounded-xl p-5 space-y-4 lg:sticky lg:top-24">
        <div>
          <p className="text-sm font-semibold text-ink">प्रश्न तालिका</p>
          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
            हल: {answeredCount} · शेष: {questions.length - answeredCount}
          </p>
        </div>

        <div className="grid grid-cols-6 gap-2">
          {questions.map((item, idx) => {
            const isAns = answers[item.id] !== undefined;
            const isRev = Boolean(markedReview[item.id]);
            const isCur = idx === currentIdx;
            let cls = 'bg-surface-muted text-ink-secondary border-transparent';
            if (isRev) {
              cls = 'bg-amber-soft text-amber border-amber/40 font-semibold';
            } else if (isAns) {
              cls = 'bg-teal-soft text-teal border-teal/40 font-semibold';
            }
            if (isCur) cls += ' ring-2 ring-navy ring-offset-1';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-9 text-xs rounded-md border tabular-nums cursor-pointer ${cls}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-ink-muted pt-2 border-t border-line">
          हरा: हल किया · पीला: समीक्षा चिह्नित · स्लेटी: शेष
        </p>
      </aside>

      {/* In-Page Confirm Submit Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-xl max-w-md w-full p-6 space-y-5 shadow-lg">
            <h3 className="text-xl font-normal text-ink">क्या आप टेस्ट सबमिट करना चाहते हैं?</h3>
            <p className="text-sm text-ink-secondary tabular-nums leading-relaxed">
              आपने <strong>{questions.length}</strong> में से <strong>{answeredCount}</strong> प्रश्न हल किए हैं और{' '}
              <strong>{questions.length - answeredCount}</strong> प्रश्न छोड़े हैं। समय शेष:{' '}
              <strong>{formatClock(secondsLeft)}</strong>।
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 text-sm bg-surface-muted text-ink rounded-lg hover:bg-line cursor-pointer"
              >
                वापस टेस्ट में जाएँ
              </button>
              <button
                type="button"
                onClick={() => finalizeTest(answers, secondsLeft)}
                className="px-4 py-2 text-sm font-semibold bg-navy text-white rounded-lg hover:bg-navy-hover cursor-pointer"
              >
                हाँ, परिणाम दिखाएँ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
