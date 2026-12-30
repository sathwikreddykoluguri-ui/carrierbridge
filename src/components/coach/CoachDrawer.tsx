import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageSquare, Send, Trash2, X } from 'lucide-react';
import { useCareerBridge } from '../../app/CareerBridgeContext';
import { apiPost, ApiError } from '../../services/api/aiClient';
import { uid } from '../../utils/cn';
import { Button, ErrorBanner } from '../ui/primitives';

interface CoachApiResponse {
  reply: string;
  suggestedActions: Array<{ label: string; prompt: string }>;
  caveat?: string;
}

const QUICK_PROMPTS = [
  'Explain my readiness score simply',
  'Help me plan this week of study',
  'Which skill gap should I close first?',
  'Suggest a starter project for my top gap',
];

export const CoachDrawer: React.FC = () => {
  const {
    coachOpen,
    setCoachOpen,
    state,
    activeCareer,
    readiness,
    appendCoachMessages,
    clearCoachMessages,
  } = useCareerBridge();
  const location = useLocation();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.coachMessages, loading, coachOpen]);

  useEffect(() => {
    if (!coachOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCoachOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [coachOpen, setCoachOpen]);

  if (!coachOpen) return null;

  const careerLabel = activeCareer.specialisationName
    ? `${activeCareer.title} (${activeCareer.specialisationName})`
    : activeCareer.title;

  const roadmapTasks = state.roadmap?.phases.flatMap((p) => p.tasks) || [];
  const completedCount = roadmapTasks.filter((t) => t.status === 'completed').length;
  const roadmapCompletionPct =
    roadmapTasks.length > 0 ? Math.round((completedCount / roadmapTasks.length) * 100) : 0;

  const sendMessage = async (text: string, isRetry = false) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError(null);
    setLastPrompt(trimmed);
    if (!isRetry) setInput('');
    const userMsg = {
      id: uid('cm'),
      role: 'user' as const,
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    if (!isRetry) appendCoachMessages([userMsg]);
    setLoading(true);

    try {
      const historyPayload = isRetry
        ? state.coachMessages.slice(-8)
        : [...state.coachMessages.slice(-8), userMsg];
      const { data } = await apiPost<CoachApiResponse>('/api/ai/coach', {
        message: trimmed,
        screenContext: location.pathname,
        history: historyPayload.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        profileSummary: {
          name: state.profile.fullName || undefined,
          targetCareer: careerLabel,
          readinessScore: readiness.score,
          topGaps: readiness.improvementSkills.slice(0, 5).map((g) => g.skill),
          strongestSkills: readiness.strongestSkills.slice(0, 5).map((g) => g.skill),
          roadmapCompletionPct,
          weeklyHours: state.profile.weeklyHours,
          recentAssessment: state.assessmentHistory[0]
            ? `${state.assessmentHistory[0].skill}: ${state.assessmentHistory[0].score}%`
            : undefined,
        },
      });

      appendCoachMessages([
        {
          id: uid('cm'),
          role: 'assistant',
          content: data.reply,
          suggestedActions: data.suggestedActions,
          caveat: data.caveat,
          timestamp: new Date().toISOString(),
        },
      ]);
      setLastPrompt(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reach the Career Coach right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setCoachOpen(false)}>
      <aside
        aria-label="CareerBridge AI Career Coach"
        className="w-full max-w-md h-full bg-[#0A1022]/95 border-l border-slate-800 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b hairline-divider flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">AI Career Coach</h2>
            <p className="text-xs text-slate-400 truncate">
              Context: {careerLabel} · {readiness.score}% readiness
            </p>
          </div>
          <div className="flex items-center gap-1">
            {state.coachMessages.length > 0 && (
              <button
                onClick={clearCoachMessages}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={() => setCoachOpen(false)}
              aria-label="Close coach panel"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {state.coachMessages.length === 0 && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 text-sm text-slate-300 leading-relaxed">
                <MessageSquare className="h-4 w-4 text-cyan-400 mb-2" />
                Ask about your current skill gaps, weekly study pacing, project choices, or interview preparation.
                Advice is grounded in your stored profile and does not modify your data automatically.
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Suggested questions</p>
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="w-full text-left rounded-xl border border-slate-800 bg-slate-900/50 hover:border-blue-500/40 hover:bg-slate-800/60 px-3.5 py-2.5 text-xs text-slate-200 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {state.coachMessages.map((msg) => (
            <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'flex flex-col items-start gap-2'}>
              <div
                className={
                  msg.role === 'user'
                    ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600/30 border border-blue-500/35 px-4 py-2.5 text-sm text-white leading-relaxed'
                    : 'max-w-[95%] rounded-2xl rounded-bl-sm bg-slate-900/80 border border-slate-800 px-4 py-3 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap'
                }
              >
                {msg.content}
                {msg.caveat && (
                  <p className="mt-2 pt-2 border-t border-slate-800 text-xs text-slate-400">{msg.caveat}</p>
                )}
              </div>
              {msg.role === 'assistant' && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.suggestedActions.map((act) => (
                    <button
                      key={act.label}
                      onClick={() => sendMessage(act.prompt)}
                      className="rounded-lg border border-slate-700/80 bg-slate-800/50 hover:border-cyan-500/40 px-2.5 py-1 text-xs text-cyan-200 transition-colors cursor-pointer"
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 px-4 py-3 text-xs text-slate-400">
              Reviewing your profile and composing advice...
            </div>
          )}

          {error && (
            <ErrorBanner
              message={error}
              onRetry={lastPrompt ? () => sendMessage(lastPrompt, true) : undefined}
              onDismiss={() => setError(null)}
            />
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t hairline-divider flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your career coach..."
            aria-label="Message AI Career Coach"
            className="flex-1 rounded-xl bg-slate-900/90 border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#4F8CFF] focus:outline-none"
          />
          <Button type="submit" loading={loading} disabled={!input.trim()} aria-label="Send message">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </aside>
    </div>
  );
};
