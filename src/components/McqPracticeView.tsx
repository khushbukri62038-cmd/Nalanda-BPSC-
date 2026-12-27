import { CheckCircle2, XCircle, Loader2, AlertCircle, RotateCw, ArrowLeft, ArrowRight, BookmarkPlus } from 'lucide-react';
import type { ChapterMeta, McqQuestion, SubjectMeta } from '../types/bpsc';

interface McqPracticeViewProps {
  chapter: ChapterMeta;
  subject: SubjectMeta;
  questions: McqQuestion[] | null;
  answers: Record<string, number>;
  currentIndex: number;
  isLoading: boolean;
  error: string | null;
  onGenerateMcqs: () => void;
  onSelectAnswer: (question: McqQuestion, optionIndex: number) => void;
  onChangeIndex: (index: number) => void;
  onResetPractice: () => void;
  onGoToTest: () => void;
  onGoToRevision: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function McqPracticeView({
  chapter,
  subject,
  questions,
  answers,
  currentIndex,
  isLoading,
  error,
  onGenerateMcqs,
  onSelectAnswer,
  onChangeIndex,
  onResetPractice,
  onGoToTest,
  onGoToRevision,
}: McqPracticeViewProps) {
  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto bg-surface border border-line rounded-xl p-12 text-center space-y-4">
        <Loader2 className="w-8 h-8 text-navy animate-spin mx-auto" />
        <h2 className="text-2xl font-normal text-ink">30 MCQ प्रश्न तैयार हो रहे हैं...</h2>
        <p className="text-sm text-ink-secondary">
          {subject.title} · {chapter.title} के लिए 4-विकल्प वाले प्रश्न और आसान हिंदी व्याख्या बनाई जा रही है।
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
            <h2 className="text-lg font-semibold text-crimson">MCQ तैयार करने में समस्या</h2>
            <p className="text-sm text-ink">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGenerateMcqs}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy text-white text-sm font-medium rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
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
        <div className="space-y-2">
          <p className="text-xs text-ink-muted">
            {subject.title} · अध्याय {chapter.order}
          </p>
          <h2 className="text-2xl sm:text-3xl font-normal text-ink">
            अध्यायवार 30 MCQ अभ्यास
          </h2>
          <p className="text-sm text-ink-secondary max-w-xl mx-auto">
            "{chapter.title}" के लिए 30 प्रश्न तैयार करें। हम एक बार में केवल एक प्रश्न पूछेंगे और गलत उत्तरों को अपने आप आपकी रिवीज़न सूची में जोड़ देंगे।
          </p>
        </div>
        <button
          type="button"
          onClick={onGenerateMcqs}
          className="px-6 py-3 bg-navy text-white text-sm font-semibold rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
        >
          30 MCQ सेट तैयार करें
        </button>
      </div>
    );
  }

  const safeIndex = Math.min(Math.max(currentIndex, 0), questions.length - 1);
  const currentQ = questions[safeIndex];
  const selectedIndex = answers[currentQ.id];
  const isAnswered = selectedIndex !== undefined;
  const isCorrect = isAnswered && selectedIndex === currentQ.correctIndex;

  let correctCount = 0;
  let wrongCount = 0;
  for (const q of questions) {
    if (answers[q.id] !== undefined) {
      if (answers[q.id] === q.correctIndex) correctCount++;
      else wrongCount++;
    }
  }
  const answeredCount = correctCount + wrongCount;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const allCompleted = answeredCount === questions.length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header & Live Progress */}
      <div className="bg-surface border border-line rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs text-ink-muted">
            {subject.title} · अध्याय {chapter.order} · एक बार में केवल 1 प्रश्न
          </p>
          <h1 className="text-2xl font-normal text-ink mt-0.5">{chapter.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums">
          <div>
            <span className="text-ink-muted">सही: </span>
            <span className="font-semibold text-teal">{correctCount}</span>
          </div>
          <div>
            <span className="text-ink-muted">गलत: </span>
            <span className="font-semibold text-crimson">{wrongCount}</span>
          </div>
          <div>
            <span className="text-ink-muted">शुद्धता: </span>
            <span className="font-semibold text-ink">{accuracy}%</span>
          </div>
          <button
            type="button"
            onClick={onResetPractice}
            className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
          >
            रीसेट करें
          </button>
        </div>
      </div>

      {/* Single Active Question Card */}
      <div className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted border-b border-line pb-4">
          <span className="font-medium text-ink tabular-nums">
            प्रश्न {safeIndex + 1} / {questions.length}
          </span>
          <div className="flex items-center gap-2">
            <span>टॉपिक: {currentQ.subtopic}</span>
            <span aria-hidden="true">·</span>
            <span>स्तर: {currentQ.difficulty}</span>
            {currentQ.pyqYear && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-navy font-medium">{currentQ.pyqYear}</span>
              </>
            )}
          </div>
        </div>

        <h2 className="text-xl sm:text-[1.35rem] leading-relaxed font-normal text-ink">
          {currentQ.question}
        </h2>

        <div className="space-y-3">
          {currentQ.options.map((opt, oIdx) => {
            let stateStyle = 'border-line bg-surface hover:bg-surface-muted text-ink';
            if (isAnswered) {
              if (oIdx === currentQ.correctIndex) {
                stateStyle = 'border-teal bg-teal-soft text-ink font-medium';
              } else if (oIdx === selectedIndex) {
                stateStyle = 'border-crimson bg-crimson-soft text-ink';
              } else {
                stateStyle = 'border-line bg-surface-muted/40 text-ink-muted';
              }
            }

            return (
              <button
                key={oIdx}
                type="button"
                disabled={isAnswered}
                onClick={() => onSelectAnswer(currentQ, oIdx)}
                className={`w-full text-left px-5 py-4 rounded-xl border text-[15px] transition-colors cursor-pointer disabled:cursor-default flex items-start gap-3 ${stateStyle}`}
              >
                <span className="font-mono text-xs font-semibold mt-1 w-6 h-6 rounded-md bg-canvas border border-line flex items-center justify-center shrink-0">
                  {OPTION_LABELS[oIdx]}
                </span>
                <span className="flex-1 leading-relaxed">{opt}</span>
                {isAnswered && oIdx === currentQ.correctIndex && (
                  <CheckCircle2 className="w-5 h-5 text-teal shrink-0 mt-0.5" />
                )}
                {isAnswered && oIdx === selectedIndex && oIdx !== currentQ.correctIndex && (
                  <XCircle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback After Answer */}
        {isAnswered && (
          <div className={`rounded-xl p-5 space-y-3 border ${isCorrect ? 'bg-teal-soft border-teal/25' : 'bg-crimson-soft border-crimson/25'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`text-sm font-semibold inline-flex items-center gap-2 ${isCorrect ? 'text-teal' : 'text-crimson'}`}>
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>बिल्कुल सही उत्तर!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    <span>गलत उत्तर। सही विकल्प: {OPTION_LABELS[currentQ.correctIndex]}</span>
                  </>
                )}
              </p>
              {!isCorrect && (
                <span className="text-xs text-crimson inline-flex items-center gap-1">
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>रिवीज़न सूची में जोड़ा गया</span>
                </span>
              )}
            </div>

            {!isCorrect && currentQ.wrongReasons[selectedIndex] && (
              <p className="text-sm text-ink leading-relaxed">
                <strong>आपका विकल्प ({OPTION_LABELS[selectedIndex]}) क्यों गलत है: </strong>
                {currentQ.wrongReasons[selectedIndex]}
              </p>
            )}

            <p className="text-sm text-ink-secondary leading-relaxed">
              <strong>आसान व्याख्या: </strong>
              {currentQ.explanation}
            </p>
          </div>
        )}

        {/* Navigation Controls */}
        <div className="pt-4 border-t border-line flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => onChangeIndex(safeIndex - 1)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-surface-muted text-ink rounded-lg hover:bg-line transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>पिछला प्रश्न</span>
          </button>

          {safeIndex + 1 < questions.length ? (
            <button
              type="button"
              onClick={() => onChangeIndex(safeIndex + 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-navy text-white rounded-lg hover:bg-navy-hover transition-colors cursor-pointer"
            >
              <span>अगला प्रश्न</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToTest}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-teal text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span>अब 30 मिनट टेस्ट दें</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Completion Banner when all 30 answered */}
      {allCompleted && (
        <div className="bg-surface border border-teal/30 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xl font-normal text-ink">
              बधाई हो! आपने सभी {questions.length} MCQ हल कर लिए।
            </h3>
            <p className="text-sm text-ink-secondary tabular-nums">
              सही: {correctCount} · गलत: {wrongCount} · शुद्धता: {accuracy}%। अब 30 मिनट का टाइमर आधारित अध्याय टेस्ट देने के लिए तैयार हैं।
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToRevision}
              className="px-4 py-2 text-sm font-medium bg-surface-muted text-ink rounded-lg hover:bg-line cursor-pointer"
            >
              गलत प्रश्न देखें
            </button>
            <button
              type="button"
              onClick={onGoToTest}
              className="px-4 py-2 text-sm font-semibold bg-navy text-white rounded-lg hover:bg-navy-hover cursor-pointer"
            >
              अध्याय टेस्ट शुरू करें
            </button>
          </div>
        </div>
      )}

      {/* Question Jump Palette */}
      <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>प्रश्न क्रमांक पर सीधे जाएँ ({answeredCount}/{questions.length} हल)</span>
          <span>हरा: सही · लाल: गलत · खाली: शेष</span>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
          {questions.map((q, idx) => {
            const ans = answers[q.id];
            const isCurrent = idx === safeIndex;
            let tile = 'bg-surface-muted text-ink-secondary hover:bg-line border-transparent';
            if (ans !== undefined) {
              tile =
                ans === q.correctIndex
                  ? 'bg-teal-soft text-teal border-teal/40 font-semibold'
                  : 'bg-crimson-soft text-crimson border-crimson/40 font-semibold';
            }
            if (isCurrent) {
              tile += ' ring-2 ring-navy ring-offset-1';
            }
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onChangeIndex(idx)}
                className={`h-9 text-xs rounded-md border tabular-nums transition-colors cursor-pointer ${tile}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
