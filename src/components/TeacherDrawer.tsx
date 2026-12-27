import { useState, useRef, useEffect } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import type { TeacherMessage } from '../types/bpsc';

interface TeacherDrawerProps {
  open: boolean;
  onClose: () => void;
  activeChapterLabel: string;
  messages: TeacherMessage[];
  isSending: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
}

const QUICK_PROMPTS = [
  'पूरापाषाण और नवपाषाण काल में सबसे आसान अंतर बताइए',
  'बिहार के चिरांद स्थल से कौन-से तथ्य याद रखें?',
  'BPSC Prelims में -1/3 नेगेटिव मार्किंग से कैसे बचें?',
];

export function TeacherDrawer({
  open,
  onClose,
  activeChapterLabel,
  messages,
  isSending,
  error,
  onSendMessage,
  onClearChat,
}: TeacherDrawerProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    onSendMessage(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="व्यक्तिगत BPSC शिक्षक संवाद"
        className="relative z-10 w-full max-w-md bg-surface border-l border-line h-full flex flex-col shadow-xl"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-normal text-ink truncate">व्यक्तिगत BPSC शिक्षक</h2>
            <p className="text-xs text-ink-muted truncate">{activeChapterLabel}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearChat}
              className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
            >
              साफ़ करें
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="बंद करें"
              className="p-2 rounded-lg text-ink-secondary hover:bg-surface-muted cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-navy text-white'
                    : 'bg-surface-muted text-ink border border-line'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex justify-start">
              <div className="bg-surface-muted border border-line rounded-xl px-4 py-3 text-sm text-ink-secondary inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-navy" />
                <span>शिक्षक उत्तर लिख रहे हैं...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-crimson-soft border border-crimson/25 rounded-lg p-3 text-xs text-crimson">
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 2 && (
          <div className="px-5 pb-3 flex flex-col gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage(q)}
                className="text-left text-xs text-navy bg-canvas hover:bg-surface-muted border border-line rounded-lg px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-line flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="अपना प्रश्न या शंका हिंदी में लिखें..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-navy/25"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="प्रश्न भेजें"
            className="p-2.5 bg-navy text-white rounded-lg hover:bg-navy-hover disabled:opacity-40 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
